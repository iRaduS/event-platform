import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { Database } from '../database/database.types.js';
import { events, organizers, ticketTiers } from '../database/schema/index.js';

/** Whole rows, every column set, so they also map to the event the catalog will serve. */
export interface NewOrganizerEvent {
  organizer: typeof organizers.$inferSelect;
  event: typeof events.$inferSelect;
  tiers: (typeof ticketTiers.$inferSelect)[];
}

@Injectable()
export class OrganizerRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** The organizer, its event and the tiers, all or nothing. */
  async insert({ organizer, event, tiers }: NewOrganizerEvent): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.insert(organizers).values(organizer);
      await tx.insert(events).values(event);
      await tx.insert(ticketTiers).values(tiers);
    });
  }
}
