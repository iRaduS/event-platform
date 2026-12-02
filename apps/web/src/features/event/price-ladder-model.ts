import type { CatalogEvent, Tier } from '@eps/contracts';

export interface PriceLadder {
  tier: Tier;
  /** Total of the next step (next ticket price plus today's fee); null when no rise is coming. */
  nextTotalCents: number | null;
  /** Only a future date: a rise already past is never shown, so nothing on screen goes stale. */
  risesAt: string | null;
}

function upcomingRise(tier: Tier, now: number): boolean {
  return (
    tier.priceRisesAt !== null &&
    tier.nextPriceCents !== null &&
    Date.parse(tier.priceRisesAt) > now
  );
}

/** The ladder of the cheapest tier on sale: today's total and, if announced, the next one. */
export function priceLadderFor(event: CatalogEvent, now: number): PriceLadder | undefined {
  const onSale = event.tiers.filter((t) => t.available > 0);
  const tier = onSale.reduce<Tier | undefined>(
    (min, t) => (!min || t.totalCents < min.totalCents ? t : min),
    undefined,
  );
  if (!tier) return undefined;
  if (!upcomingRise(tier, now) || tier.nextPriceCents === null) {
    return { tier, nextTotalCents: null, risesAt: null };
  }
  return {
    tier,
    nextTotalCents: tier.nextPriceCents + tier.feeCents,
    risesAt: tier.priceRisesAt,
  };
}

/** The design's step chart in a 100×100 box: y from price, the future step dashed. */
export function ladderGeometry(prices: readonly number[]) {
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const y = (v: number) => 88 - ((v - min) / Math.max(1, max - min)) * 70;
  const w = 100 / prices.length;
  const step = (i: number) => `${i * w} ${y(prices[i] ?? min)} H${(i + 1) * w}`;
  const [first = min] = prices;
  return {
    past: `M${step(0)}`,
    future: prices.length > 1 ? `M${w} ${y(first)} L${step(1)}` : '',
    area: `M${step(0)} V100 H0 Z`,
    hereX: w / 2,
    hereY: y(first),
  };
}
