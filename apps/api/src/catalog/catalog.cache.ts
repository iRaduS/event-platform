import {
  type CatalogEvent,
  type EventListResponse,
  eventListResponseSchema,
  eventSchema,
} from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import type { z } from 'zod';
import { SingleFlight } from '../common/single-flight.js';
import { SharedStore } from '../shared-state/shared-store.js';

const TTL_MS = 2_000;
const LIST_KEY = 'catalog:events';
const eventKey = (id: string) => `catalog:event:${id}`;

/**
 * The catalog for two seconds, shared by the instances, so browsing in a crowd leaves Postgres
 * to the holds. The stock it shows can be that old, which is still data. Holds, orders and the
 * Drop Lab read Postgres, never this. Only with Redis; when Redis errs, the catalog is read
 * from Postgres as if nothing were cached. Concurrent misses in one process share one read, so
 * an expiring entry does not send every waiting request to Postgres.
 */
@Injectable()
export class CatalogCache {
  private readonly loading = new SingleFlight();

  constructor(private readonly store: SharedStore) {}

  list(load: () => Promise<EventListResponse>): Promise<EventListResponse> {
    return this.through(LIST_KEY, eventListResponseSchema, load);
  }

  event(id: string, load: () => Promise<CatalogEvent>): Promise<CatalogEvent> {
    return this.through(eventKey(id), eventSchema, load);
  }

  /** After Organizer Studio adds an event: every instance lists it on the next request. */
  async dropList(): Promise<void> {
    await this.store.delete(LIST_KEY).catch(() => undefined);
  }

  private async through<T>(key: string, schema: z.ZodType<T>, load: () => Promise<T>) {
    if (!this.store.shared) return load();
    const cached = await this.store.get(key).catch(() => null);
    if (cached !== null) return schema.parse(JSON.parse(cached));
    return this.loading.run(key, async () => {
      const fresh = await load();
      await this.store.set(key, JSON.stringify(fresh), TTL_MS).catch(() => undefined);
      return fresh;
    });
  }
}
