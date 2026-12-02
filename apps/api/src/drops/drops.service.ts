import type { DropStatsResponse, DropTierStats, DropTokenResponse } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { asc, eq, sql } from 'drizzle-orm';
import type { Database } from '../database/database.types.js';
import { holds, ticketTiers } from '../database/schema/index.js';
import { ApiException } from '../errors/api.exception.js';
import { DropTokenSigner } from './drop-token.signer.js';
import { HoldResponseCounter } from './hold-response-counter.js';
import { TierFlagsCache } from './tier-flags.cache.js';

const ticketsIn = (status: 'active' | 'converted') =>
  sql<number>`coalesce(sum(${holds.qty}) filter (where ${holds.status} = ${status}), 0)::int`;

@Injectable()
export class DropsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly signer: DropTokenSigner,
    private readonly tiers: TierFlagsCache,
    private readonly responses: HoldResponseCounter,
  ) {}

  async issueToken(sessionId: string, tierId: string): Promise<DropTokenResponse> {
    const tier = await this.tiers.find(tierId);
    if (!tier?.drop) throw new ApiException('not_found', `No drop tier with id ${tierId}`);
    return this.signer.issue(sessionId, tier.id);
  }

  /** Drop Lab counters: every number is read from the database, never made up by the UI. */
  async stats(): Promise<DropStatsResponse> {
    const rows = await this.db
      .select({
        tierId: ticketTiers.id,
        eventId: ticketTiers.eventId,
        name: ticketTiers.name,
        capacity: ticketTiers.capacity,
        available: ticketTiers.available,
        heldTickets: ticketsIn('active'),
        soldTickets: ticketsIn('converted'),
      })
      .from(ticketTiers)
      .leftJoin(holds, eq(holds.tierId, ticketTiers.id))
      .where(eq(ticketTiers.drop, true))
      .groupBy(ticketTiers.id)
      .orderBy(asc(ticketTiers.id));
    const tiers: DropTierStats[] = rows.map((row) => ({
      ...row,
      oversold: Math.max(0, row.heldTickets + row.soldTickets - row.capacity),
    }));
    const responses = await this.responses.snapshot();
    return { tiers, responses, updatedAt: new Date().toISOString() };
  }
}
