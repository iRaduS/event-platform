import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { count, notInArray, sql } from 'drizzle-orm';
import { CatalogCache } from '../catalog/catalog.cache.js';
import type { Database } from '../database/database.types.js';
import { events, organizers, ticketTiers } from '../database/schema/index.js';
import { SEED_ORGANIZER_IDS } from '../seed/seed.constants.js';

/** Names the advisory lock that serializes Studio inserts; any constant of its own works. */
const STUDIO_LOCK_ID = 7_201_029;

/** Whole rows, every column set, so they also map to the event the catalog will serve. */
export interface NewOrganizerEvent {
  organizer: typeof organizers.$inferSelect;
  event: typeof events.$inferSelect;
  tiers: (typeof ticketTiers.$inferSelect)[];
}

type Executor = Pick<Database, 'select'>;

/** Events made in Studio: every organizer but the dataset's own. */
async function countStudioEvents(db: Executor): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(events)
    .where(notInArray(events.organizerId, [...SEED_ORGANIZER_IDS]));
  return row?.n ?? 0;
}

@Injectable()
export class OrganizerRepository {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly catalogCache: CatalogCache,
  ) {}

  countStudioEvents(): Promise<number> {
    return countStudioEvents(this.db);
  }

  /**
   * The organizer, its event and the tiers, all or nothing; false, with nothing written, once
   * `cap` Studio events exist. The lock keeps two concurrent inserts from both taking the last
   * place. After an insert the cached catalog list is stale.
   */
  async insertWithinCap(
    { organizer, event, tiers }: NewOrganizerEvent,
    cap: number,
  ): Promise<boolean> {
    const inserted = await this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(${STUDIO_LOCK_ID})`);
      if ((await countStudioEvents(tx)) >= cap) return false;
      await tx.insert(organizers).values(organizer);
      await tx.insert(events).values(event);
      await tx.insert(ticketTiers).values(tiers);
      return true;
    });
    if (inserted) await this.catalogCache.dropList();
    return inserted;
  }
}
