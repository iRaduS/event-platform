import { z } from 'zod';
import { readDataFile } from '../data-files/read-data-file.js';
import type { events, organizers, posts, ticketTiers } from '../database/schema/index.js';
import type { BuiltinThemes } from '../themes/seed-themes.js';
import {
  type DatasetEvent,
  type DatasetPost,
  type DatasetTier,
  datasetEventSchema,
  datasetPostSchema,
  datasetTierSchema,
} from './dataset.schema.js';
import { DROP_TIER_IDS, SEED_ORGANIZER_IDS } from './seed.constants.js';

export interface SeedRows {
  organizers: (typeof organizers.$inferInsert)[];
  events: (typeof events.$inferInsert)[];
  tiers: (typeof ticketTiers.$inferInsert)[];
  posts: (typeof posts.$inferInsert)[];
}

function toEventRow(event: DatasetEvent): typeof events.$inferInsert {
  return {
    id: event.id,
    organizerId: event.organizer_id,
    theme: null,
    name: event.name,
    kind: event.kind,
    zone: event.zone,
    startsAt: new Date(event.start),
    endsAt: new Date(event.end),
    tags: event.tags,
    minAge: event.min_age,
    description: event.description,
    demo: event.demo,
    brand: event.brand,
    energy: event.energy,
    artists: event.announced_artists,
    groupFit: event.group_fit,
    daytime: event.daytime,
  };
}

function toTierRow(tier: DatasetTier, organizerId: string): typeof ticketTiers.$inferInsert {
  return {
    id: tier.id,
    eventId: tier.event_id,
    organizerId,
    name: tier.name,
    priceCents: tier.price_cents,
    feeCents: tier.fee_cents,
    capacity: tier.capacity,
    available: tier.capacity,
    priceRisesAt: tier.price_rises_at === null ? null : new Date(tier.price_rises_at),
    nextPriceCents: tier.next_price_cents,
    demo: tier.demo,
    drop: DROP_TIER_IDS.includes(tier.id),
  };
}

function toPostRow(post: DatasetPost): typeof posts.$inferInsert {
  return {
    id: post.id,
    eventId: post.event_id,
    kind: post.kind,
    caption: post.caption,
    tags: post.tags,
    synthetic: post.synthetic,
  };
}

/** Reads data/generated/ and the seed themes into insertable rows. */
export async function loadSeedRows(dataDir: string, themes: BuiltinThemes): Promise<SeedRows> {
  const [eventList, tierList, postList] = await Promise.all([
    readDataFile(dataDir, 'generated/events.json', z.array(datasetEventSchema)),
    readDataFile(dataDir, 'generated/tiers.json', z.array(datasetTierSchema)),
    readDataFile(dataDir, 'generated/posts.json', z.array(datasetPostSchema)),
  ]);
  const organizerOf = new Map(eventList.map((event) => [event.id, event.organizer_id]));
  return {
    organizers: SEED_ORGANIZER_IDS.map((id) => ({ id, name: themes[id].name, theme: themes[id] })),
    events: eventList.map(toEventRow),
    tiers: tierList.map((tier) => {
      const organizerId = organizerOf.get(tier.event_id);
      if (organizerId === undefined) throw new Error(`Tier ${tier.id} has an unknown event`);
      return toTierRow(tier, organizerId);
    }),
    posts: postList.map(toPostRow),
  };
}
