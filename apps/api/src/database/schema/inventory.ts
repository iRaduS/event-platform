import { HOLD_MAX_QTY } from '@eps/contracts';
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { ticketTiers } from './catalog.js';
import { sqlStringList } from './sql-literals.js';

/** A hold leaves `active` exactly once; only that transition moves tickets. */
export const HOLD_STATUSES = ['active', 'released', 'expired', 'converted'] as const;

export type HoldStatus = (typeof HOLD_STATUSES)[number];

export const holds = pgTable(
  'holds',
  {
    id: uuid().primaryKey().defaultRandom(),
    tierId: text('tier_id')
      .notNull()
      .references(() => ticketTiers.id),
    sessionId: uuid('session_id').notNull(),
    qty: integer().notNull(),
    status: text({ enum: HOLD_STATUSES }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    extended: boolean().notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('holds_tier_id_idx').on(t.tierId),
    // Serves the expiry sweep, which only ever looks at active holds.
    index('holds_active_expires_at_idx')
      .on(t.expiresAt)
      .where(sql`${t.status} = 'active'`),
    // Backstop for the reserve, which releases a session's active hold on a tier before taking
    // the new one; it also serves that lookup.
    uniqueIndex('holds_session_tier_active_idx')
      .on(t.sessionId, t.tierId)
      .where(sql`${t.status} = 'active'`),
    check('holds_qty_check', sql`${t.qty} between 1 and ${sql.raw(String(HOLD_MAX_QTY))}`),
    check('holds_status_check', sql`${t.status} in (${sqlStringList(HOLD_STATUSES)})`),
  ],
);
