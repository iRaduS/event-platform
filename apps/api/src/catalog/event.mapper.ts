import type { CatalogEvent, Theme, Tier } from '@eps/contracts';
import { toVenueIso } from '../common/venue-time.js';
import type { ticketTiers } from '../database/schema/index.js';
import type { EventWithTiers } from './catalog.repository.js';

export function toTier(row: typeof ticketTiers.$inferSelect): Tier {
  return {
    id: row.id,
    name: row.name,
    priceCents: row.priceCents,
    feeCents: row.feeCents,
    totalCents: row.priceCents + row.feeCents,
    capacity: row.capacity,
    available: row.available,
    priceRisesAt: row.priceRisesAt === null ? null : toVenueIso(row.priceRisesAt),
    nextPriceCents: row.nextPriceCents,
    demo: row.demo,
    drop: row.drop,
  };
}

export function toCatalogEvent(row: EventWithTiers, theme: Theme): CatalogEvent {
  return {
    id: row.id,
    organizerId: row.organizerId,
    brand: row.brand,
    kind: row.kind,
    name: row.name,
    zone: row.zone,
    startsAt: toVenueIso(row.startsAt),
    endsAt: toVenueIso(row.endsAt),
    tags: row.tags,
    minAge: row.minAge,
    description: row.description,
    artists: row.artists,
    demo: row.demo,
    energy: row.energy,
    theme,
    tiers: row.tiers.map(toTier),
  };
}
