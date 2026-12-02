import type { Tier } from '@eps/contracts';

export interface UpcomingRise {
  /** When the price rises, still ahead of `now`. */
  at: string;
  nextPriceCents: number;
}

/**
 * A tier's announced price rise, only while it is ahead: a date already past is no rise at all,
 * so Nova never quotes a stale one. The web's price ladder applies the same rule.
 */
export function upcomingRise(tier: Tier, now: number): UpcomingRise | null {
  const { priceRisesAt, nextPriceCents } = tier;
  if (priceRisesAt === null || nextPriceCents === null) return null;
  return Date.parse(priceRisesAt) > now ? { at: priceRisesAt, nextPriceCents } : null;
}
