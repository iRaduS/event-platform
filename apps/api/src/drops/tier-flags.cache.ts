import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import type { Database } from '../database/database.types.js';
import { ticketTiers } from '../database/schema/index.js';

export interface TierFlags {
  id: string;
  drop: boolean;
}

/** A re-seed that flips a drop flag shows up within this. */
const TTL_MS = 30_000;

interface Entry {
  flags: Promise<TierFlags | undefined>;
  expiresAt: number;
}

/**
 * Whether a tier exists and is a drop: catalog facts every hold and token request needs, so a
 * drop burst would otherwise spend a pooled connection on them per request. Only found tiers
 * are kept (arbitrary ids cannot grow the map), and concurrent misses share one query.
 * Inventory is never cached: `available` is read and changed only by the hold statements.
 */
@Injectable()
export class TierFlagsCache {
  private readonly entries = new Map<string, Entry>();

  constructor(@InjectDrizzle() private readonly db: Database) {}

  find(tierId: string): Promise<TierFlags | undefined> {
    const cached = this.entries.get(tierId);
    if (cached && cached.expiresAt > Date.now()) return cached.flags;
    const flags = this.query(tierId);
    this.entries.set(tierId, { flags, expiresAt: Date.now() + TTL_MS });
    const forget = () => {
      this.entries.delete(tierId);
    };
    void flags.then((found) => {
      if (!found) forget();
    }, forget);
    return flags;
  }

  private async query(tierId: string): Promise<TierFlags | undefined> {
    const [tier] = await this.db
      .select({ id: ticketTiers.id, drop: ticketTiers.drop })
      .from(ticketTiers)
      .where(eq(ticketTiers.id, tierId));
    return tier;
  }
}
