import type { RecoItem, RecoRequest } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq, sql } from 'drizzle-orm';
import type { Database } from '../database/database.types.js';
import { events, ticketTiers } from '../database/schema/index.js';
import { type Candidate, scoreCandidate } from './fallback-scoring.js';

/** Ranks the catalog by tags in the API when ml does not answer in time. */
@Injectable()
export class FallbackRanker {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async rank(request: RecoRequest): Promise<RecoItem[]> {
    const disliked = new Set(request.disliked);
    const candidates = await this.candidates();
    return candidates
      .filter((event) => !disliked.has(event.id))
      .map((event) => scoreCandidate(request, event, request.locale))
      .sort((a, b) => b.score - a.score || a.eventId.localeCompare(b.eventId))
      .slice(0, request.k);
  }

  private candidates(): Promise<Candidate[]> {
    return this.db
      .select({
        id: events.id,
        tags: events.tags,
        energy: events.energy,
        groupFit: events.groupFit,
        entryCents: sql<number | null>`min(${ticketTiers.priceCents} + ${ticketTiers.feeCents})`,
      })
      .from(events)
      .leftJoin(ticketTiers, eq(ticketTiers.eventId, events.id))
      .groupBy(events.id);
  }
}
