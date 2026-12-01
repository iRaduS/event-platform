import type { EventKind, GroupAnswer, Theme } from '@eps/contracts';
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export type GroupFit = Record<GroupAnswer, number>;

const EVENT_KINDS = ['festival', 'experience'] as const satisfies readonly EventKind[];

export const organizers = pgTable('organizers', {
  id: text().primaryKey(),
  name: text().notNull(),
  theme: jsonb().$type<Theme>().notNull(),
});

export const events = pgTable(
  'events',
  {
    id: text().primaryKey(),
    organizerId: text('organizer_id')
      .notNull()
      .references(() => organizers.id),
    /** Null for most events: the screen then takes the organizer's theme. */
    theme: jsonb().$type<Theme>(),
    name: text().notNull(),
    kind: text({ enum: EVENT_KINDS }).notNull(),
    zone: text().notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    tags: text().array().notNull(),
    minAge: integer('min_age'),
    description: text().notNull(),
    demo: boolean().notNull(),
    brand: text().notNull(),
    energy: smallint().notNull(),
    artists: text().array().notNull(),
    groupFit: jsonb('group_fit').$type<GroupFit>().notNull(),
    daytime: text().notNull(),
  },
  (t) => [
    index('events_organizer_id_idx').on(t.organizerId),
    check('events_kind_check', sql`${t.kind} in ('festival', 'experience')`),
    check('events_energy_check', sql`${t.energy} between 1 and 5`),
  ],
);

export const ticketTiers = pgTable(
  'ticket_tiers',
  {
    id: text().primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id),
    /** Denormalized from the event so inventory can later be partitioned by organizer. */
    organizerId: text('organizer_id')
      .notNull()
      .references(() => organizers.id),
    name: text().notNull(),
    priceCents: integer('price_cents').notNull(),
    feeCents: integer('fee_cents').notNull(),
    capacity: integer().notNull(),
    available: integer().notNull(),
    priceRisesAt: timestamp('price_rises_at', { withTimezone: true }),
    nextPriceCents: integer('next_price_cents'),
    demo: boolean().notNull(),
    drop: boolean().notNull().default(false),
  },
  (t) => [
    index('ticket_tiers_event_id_idx').on(t.eventId),
    index('ticket_tiers_organizer_id_idx').on(t.organizerId),
    check('ticket_tiers_available_check', sql`${t.available} >= 0`),
    // More tickets back than exist would mean a hold was released twice: fail instead.
    check('ticket_tiers_available_capacity_check', sql`${t.available} <= ${t.capacity}`),
    check(
      'ticket_tiers_price_check',
      sql`${t.priceCents} >= 0 and ${t.feeCents} >= 0 and ${t.nextPriceCents} >= 0`,
    ),
  ],
);

export const posts = pgTable(
  'posts',
  {
    id: text().primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id),
    kind: text().notNull(),
    caption: text().notNull(),
    tags: text().array().notNull(),
    synthetic: boolean().notNull(),
  },
  (t) => [index('posts_event_id_idx').on(t.eventId)],
);
