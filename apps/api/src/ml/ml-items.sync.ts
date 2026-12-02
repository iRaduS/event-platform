import { setTimeout as sleep } from 'node:timers/promises';
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq, min, notInArray, sql } from 'drizzle-orm';
import { toVenueIso } from '../common/venue-time.js';
import type { Database } from '../database/database.types.js';
import { events, ticketTiers } from '../database/schema/index.js';
import { SEED_ORGANIZER_IDS } from '../seed/seed.constants.js';
import type { MlItem } from './ml-item.js';
import { MlClient, MlHttpError } from './ml.client.js';

const PUSH_TIMEOUT_MS = 2_000;
const RETRY_MIN_MS = 1_000;
const RETRY_MAX_MS = 30_000;

/**
 * Organizer-created events live in ml's memory only, so they vanish when ml restarts. This
 * re-sends them at boot and whenever ml answers again after failing, retrying in the background
 * until ml accepts them (an item ml refuses with a 4xx is logged and skipped); nothing waits on it.
 */
@Injectable()
export class MlItemsSync implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(MlItemsSync.name);
  private readonly stopped = new AbortController();
  private running: Promise<void> | undefined;

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly ml: MlClient,
  ) {}

  onApplicationBootstrap(): void {
    this.ml.onRecovery(() => {
      this.resyncInBackground();
    });
    this.resyncInBackground();
  }

  onApplicationShutdown(): void {
    this.stopped.abort();
  }

  /** Sends one new item now; on failure the background resync picks it up later. */
  async push(item: MlItem): Promise<void> {
    try {
      await this.save(item);
    } catch (error) {
      this.logger.warn(`ml did not take item ${item.id}, retrying later: ${String(error)}`);
      this.resyncInBackground();
    }
  }

  /** A 4xx will not change on a retry: logged and skipped, so later items still get through. */
  private async save(item: MlItem): Promise<void> {
    try {
      await this.ml.saveItem(item, PUSH_TIMEOUT_MS);
    } catch (error) {
      if (!(error instanceof MlHttpError && error.rejected)) throw error;
      this.logger.error(`ml refused item ${item.id} (${String(error.status)}); not retrying it`);
    }
  }

  private resyncInBackground(): void {
    this.running ??= this.resync().finally(() => {
      this.running = undefined;
    });
  }

  private async resync(): Promise<void> {
    for (let attempt = 0; !this.stopped.signal.aborted; attempt += 1) {
      try {
        const items = await this.organizerItems();
        for (const item of items) await this.save(item);
        if (items.length > 0) this.logger.log(`Sent ${items.length} organizer events to ml`);
        return;
      } catch {
        const delay = Math.min(RETRY_MAX_MS, RETRY_MIN_MS * 2 ** attempt);
        await sleep(delay, undefined, { signal: this.stopped.signal, ref: false }).catch(
          () => undefined,
        );
      }
    }
  }

  /** Every event outside the seed's organizers, with its cheapest tier total. */
  private async organizerItems(): Promise<MlItem[]> {
    const rows = await this.db
      .select({
        id: events.id,
        name: events.name,
        description: events.description,
        tags: events.tags,
        energy: events.energy,
        groupFit: events.groupFit,
        startsAt: events.startsAt,
        endsAt: events.endsAt,
        entryCents: min(sql<number>`${ticketTiers.priceCents} + ${ticketTiers.feeCents}`),
      })
      .from(events)
      .innerJoin(ticketTiers, eq(ticketTiers.eventId, events.id))
      .where(notInArray(events.organizerId, [...SEED_ORGANIZER_IDS]))
      .groupBy(events.id);
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      tags: row.tags,
      energy: row.energy,
      groupFit: row.groupFit,
      priceTotalCents: Number(row.entryCents ?? 0),
      start: toVenueIso(row.startsAt),
      end: toVenueIso(row.endsAt),
    }));
  }
}
