import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import type { Database } from '../database/database.types.js';
import {
  events,
  holds,
  orders,
  organizers,
  ticketTiers,
  tickets,
} from '../database/schema/index.js';

export type TicketRow = NonNullable<Awaited<ReturnType<TicketsRepository['findById']>>>;

@Injectable()
export class TicketsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** The ticket with its tier, its event and both candidate themes, in one query. */
  async findById(ticketId: string) {
    const [row] = await this.db
      .select({
        id: tickets.id,
        orderId: tickets.orderId,
        holderName: tickets.holderName,
        qrToken: tickets.qrToken,
        tierName: ticketTiers.name,
        event: {
          id: events.id,
          name: events.name,
          brand: events.brand,
          kind: events.kind,
          zone: events.zone,
          startsAt: events.startsAt,
          endsAt: events.endsAt,
        },
        eventTheme: events.theme,
        organizerTheme: organizers.theme,
      })
      .from(tickets)
      .innerJoin(orders, eq(tickets.orderId, orders.id))
      .innerJoin(holds, eq(orders.holdId, holds.id))
      .innerJoin(ticketTiers, eq(holds.tierId, ticketTiers.id))
      .innerJoin(events, eq(ticketTiers.eventId, events.id))
      .innerJoin(organizers, eq(events.organizerId, organizers.id))
      .where(eq(tickets.id, ticketId));
    return row;
  }
}
