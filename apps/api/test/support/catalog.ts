import type { Database } from '../../src/database/database.types.js';
import { events } from '../../src/database/schema/index.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** A NIBIRU event `inDays` from now, lasting `days`, for tests that need dates near today. */
export async function insertEventSoon(
  db: Database,
  id: string,
  inDays: number,
  days = 2,
): Promise<void> {
  const startsAt = new Date(Date.now() + inDays * DAY_MS);
  await db.insert(events).values({
    id,
    organizerId: 'nibiru',
    theme: null,
    name: id.toUpperCase(),
    kind: 'festival',
    zone: 'arena',
    startsAt,
    endsAt: new Date(startsAt.getTime() + (days - 1) * DAY_MS),
    tags: ['rock'],
    minAge: null,
    description: 'Test event',
    demo: true,
    brand: 'nibiru',
    energy: 4,
    artists: [],
    groupFit: { solo: 0.5, cuplu: 0.5, prieteni: 1, familie: 0.2 },
    daytime: 'night',
  });
}
