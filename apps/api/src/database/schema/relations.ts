import { relations } from 'drizzle-orm';
import { events, organizers, ticketTiers } from './catalog.js';

/** For relational queries (`db.query.events`); foreign keys come from `references()`. */
export const eventsRelations = relations(events, ({ many, one }) => ({
  organizer: one(organizers, { fields: [events.organizerId], references: [organizers.id] }),
  tiers: many(ticketTiers),
}));

export const ticketTiersRelations = relations(ticketTiers, ({ one }) => ({
  event: one(events, { fields: [ticketTiers.eventId], references: [events.id] }),
}));
