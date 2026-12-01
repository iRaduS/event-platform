import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { asc, eq } from 'drizzle-orm';
import type { Database } from '../database/database.types.js';
import { events, ticketTiers } from '../database/schema/index.js';

const withTiersAndOrganizerTheme = {
  tiers: { orderBy: [asc(ticketTiers.priceCents), asc(ticketTiers.id)] },
  organizer: { columns: { theme: true as const } },
};

export type EventWithTiers = NonNullable<Awaited<ReturnType<CatalogRepository['findById']>>>;

/** One relational query per call: the event, its tiers and its organizer's theme. */
@Injectable()
export class CatalogRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  findAll() {
    return this.db.query.events.findMany({
      with: withTiersAndOrganizerTheme,
      orderBy: [asc(events.startsAt), asc(events.id)],
    });
  }

  findById(id: string) {
    return this.db.query.events.findFirst({
      with: withTiersAndOrganizerTheme,
      where: eq(events.id, id),
    });
  }
}
