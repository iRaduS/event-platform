import type { OrderStatus } from '@eps/contracts';
import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { organizers } from './catalog.js';
import { holds } from './inventory.js';
import { sqlStringList } from './sql-literals.js';

const ORDER_STATUSES = ['paid'] as const satisfies readonly OrderStatus[];

export const orders = pgTable(
  'orders',
  {
    id: uuid().primaryKey().defaultRandom(),
    organizerId: text('organizer_id')
      .notNull()
      .references(() => organizers.id),
    /** UNIQUE: a hold becomes at most one order. */
    holdId: uuid('hold_id')
      .notNull()
      .unique()
      .references(() => holds.id),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    /** SHA-256 of the order request: a retried key must carry the same request. */
    requestHash: text('request_hash').notNull(),
    totalCents: integer('total_cents').notNull(),
    status: text({ enum: ORDER_STATUSES }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('orders_organizer_id_idx').on(t.organizerId),
    check('orders_total_check', sql`${t.totalCents} >= 0`),
    check('orders_status_check', sql`${t.status} in (${sqlStringList(ORDER_STATUSES)})`),
  ],
);

export const tickets = pgTable(
  'tickets',
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id),
    holderName: text('holder_name').notNull(),
    qrToken: text('qr_token').notNull().unique(),
  },
  (t) => [index('tickets_order_id_idx').on(t.orderId)],
);
