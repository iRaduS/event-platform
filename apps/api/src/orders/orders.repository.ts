import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt, sql } from 'drizzle-orm';
import type { Database } from '../database/database.types.js';
import { holds, orders, ticketTiers, tickets } from '../database/schema/index.js';
import type { HoldState } from '../holds/hold-state.js';
import { MIN_CHECKOUT_SECONDS, newQrToken, type OrderRecord } from './order-request.js';

const minCheckoutTime = sql`make_interval(secs => ${MIN_CHECKOUT_SECONDS})`;

export interface CheckoutHold extends HoldState {
  qty: number;
  /** Made less than MIN_CHECKOUT_SECONDS ago, by the database clock. */
  tooFast: boolean;
}

export interface StoredOrder extends OrderRecord {
  sessionId: string;
  requestHash: string;
}

export interface NewOrder {
  holdId: string;
  sessionId: string;
  idempotencyKey: string;
  requestHash: string;
  holderNames: string[];
}

@Injectable()
export class OrdersRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findCheckoutHold(holdId: string, sessionId: string): Promise<CheckoutHold | undefined> {
    const [hold] = await this.db
      .select({
        qty: holds.qty,
        status: holds.status,
        extended: holds.extended,
        expired: sql<boolean>`${holds.expiresAt} <= now()`,
        tooFast: sql<boolean>`${holds.createdAt} > now() - ${minCheckoutTime}`,
      })
      .from(holds)
      .where(and(eq(holds.id, holdId), eq(holds.sessionId, sessionId)));
    return hold;
  }

  async findByKey(idempotencyKey: string): Promise<StoredOrder | undefined> {
    const [order] = await this.db
      .select({
        id: orders.id,
        status: orders.status,
        totalCents: orders.totalCents,
        sessionId: holds.sessionId,
        requestHash: orders.requestHash,
      })
      .from(orders)
      .innerJoin(holds, eq(orders.holdId, holds.id))
      .where(eq(orders.idempotencyKey, idempotencyKey));
    if (!order) return undefined;
    const orderTickets = await this.db
      .select({ id: tickets.id, holderName: tickets.holderName })
      .from(tickets)
      .where(eq(tickets.orderId, order.id));
    return { ...order, tickets: orderTickets };
  }

  /**
   * Turns the hold into a paid order with named tickets, in one transaction. Undefined when the
   * hold stopped being active and unexpired since it was checked. The total comes from the tier.
   */
  async place(order: NewOrder): Promise<OrderRecord | undefined> {
    return this.db.transaction(async (tx) => {
      const [hold] = await tx
        .update(holds)
        .set({ status: 'converted' })
        .where(
          and(
            eq(holds.id, order.holdId),
            eq(holds.sessionId, order.sessionId),
            eq(holds.status, 'active'),
            gt(holds.expiresAt, sql`now()`),
          ),
        )
        .returning({ tierId: holds.tierId, qty: holds.qty });
      if (!hold) return undefined;
      const [tier] = await tx
        .select({
          organizerId: ticketTiers.organizerId,
          totalCents: sql<number>`${ticketTiers.priceCents} + ${ticketTiers.feeCents}`,
        })
        .from(ticketTiers)
        .where(eq(ticketTiers.id, hold.tierId));
      if (!tier) throw new Error(`Hold ${order.holdId} points at a missing tier`);
      const [created] = await tx
        .insert(orders)
        .values({
          organizerId: tier.organizerId,
          holdId: order.holdId,
          idempotencyKey: order.idempotencyKey,
          requestHash: order.requestHash,
          totalCents: tier.totalCents * hold.qty,
          status: 'paid',
        })
        .returning({ id: orders.id, status: orders.status, totalCents: orders.totalCents });
      if (!created) throw new Error('INSERT ... RETURNING returned no order');
      const holderRows = order.holderNames.map((holderName) => ({
        orderId: created.id,
        holderName,
        qrToken: newQrToken(),
      }));
      const orderTickets = await tx
        .insert(tickets)
        .values(holderRows)
        .returning({ id: tickets.id, holderName: tickets.holderName });
      return { ...created, tickets: orderTickets };
    });
  }
}
