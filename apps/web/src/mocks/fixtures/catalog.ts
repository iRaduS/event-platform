import { type CatalogEvent, eventListResponseSchema, type Tier } from '@eps/contracts';
import generatedEvents from '@data/generated/events.json';
import generatedTiers from '@data/generated/tiers.json';
import { BUILTIN_THEMES, isBuiltinThemeId } from '@/features/theme/builtin-themes';

/** Like the API's seed (apps/api/src/seed/seed.constants.ts): holds here need a drop token. */
const DROP_TIER_IDS: readonly string[] = ['nebula-x-2027-ultra-vip'];

function tiersOf(eventId: string): Tier[] {
  return generatedTiers
    .filter((t) => t.event_id === eventId)
    .map((t) => ({
      id: t.id,
      name: t.name,
      priceCents: t.price_cents,
      feeCents: t.fee_cents,
      totalCents: t.price_cents + t.fee_cents,
      capacity: t.capacity,
      available: t.capacity,
      priceRisesAt: t.price_rises_at,
      nextPriceCents: t.next_price_cents,
      demo: t.demo,
      drop: DROP_TIER_IDS.includes(t.id),
    }));
}

/** Resolved like the API: organizer theme (events carry none of their own), else platform. */
function themeOf(organizerId: string) {
  return isBuiltinThemeId(organizerId) ? BUILTIN_THEMES[organizerId] : BUILTIN_THEMES.platform;
}

/** The S2 catalog in the GET /events shape, validated by the same contract the API uses. */
export const MOCK_EVENTS: CatalogEvent[] = eventListResponseSchema.parse({
  items: generatedEvents.map((e) => ({
    id: e.id,
    organizerId: e.organizer_id,
    brand: e.brand,
    kind: e.kind,
    name: e.name,
    zone: e.zone,
    startsAt: e.start,
    endsAt: e.end,
    tags: e.tags,
    minAge: e.min_age,
    description: e.description,
    artists: e.announced_artists,
    demo: e.demo,
    energy: e.energy,
    theme: themeOf(e.organizer_id),
    tiers: tiersOf(e.id),
  })),
}).items;
