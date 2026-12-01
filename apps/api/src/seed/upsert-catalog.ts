import type { Transaction } from '../database/database.types.js';
import { excludedSet } from '../database/excluded-set.js';
import { events, organizers, posts, ticketTiers } from '../database/schema/index.js';
import type { SeedRows } from './seed-rows.js';

const EVENT_COLUMNS = [
  'organizerId',
  'theme',
  'name',
  'kind',
  'zone',
  'startsAt',
  'endsAt',
  'tags',
  'minAge',
  'description',
  'demo',
  'brand',
  'energy',
  'artists',
  'groupFit',
  'daytime',
] as const;

/** Everything but `capacity` and `available`: inventory is live state a re-seed must not reset. */
const TIER_COLUMNS = [
  'eventId',
  'organizerId',
  'name',
  'priceCents',
  'feeCents',
  'priceRisesAt',
  'nextPriceCents',
  'demo',
  'drop',
] as const;

const POST_COLUMNS = ['eventId', 'kind', 'caption', 'tags', 'synthetic'] as const;

/** Upserts by id, parents first, so the foreign keys hold at every step. */
export async function upsertCatalog(tx: Transaction, rows: SeedRows): Promise<void> {
  await tx
    .insert(organizers)
    .values(rows.organizers)
    .onConflictDoUpdate({ target: organizers.id, set: excludedSet(organizers, ['name', 'theme']) });
  await tx
    .insert(events)
    .values(rows.events)
    .onConflictDoUpdate({ target: events.id, set: excludedSet(events, EVENT_COLUMNS) });
  await tx
    .insert(ticketTiers)
    .values(rows.tiers)
    .onConflictDoUpdate({ target: ticketTiers.id, set: excludedSet(ticketTiers, TIER_COLUMNS) });
  await tx
    .insert(posts)
    .values(rows.posts)
    .onConflictDoUpdate({ target: posts.id, set: excludedSet(posts, POST_COLUMNS) });
}
