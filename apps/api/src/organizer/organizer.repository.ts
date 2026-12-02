import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { Database } from '../database/database.types.js';
import { events, organizers, ticketTiers } from '../database/schema/index.js';

export interface NewOrganizerEvent {
  organizer: typeof organizers.$inferInsert;
  event: typeof events.$inferInsert;
  tiers: (typeof ticketTiers.$inferInsert)[];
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
