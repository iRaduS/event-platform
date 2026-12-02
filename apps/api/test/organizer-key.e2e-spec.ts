import { apiErrorSchema, ORGANIZER_KEY_HEADER } from '@eps/contracts';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { events, organizers, ticketTiers } from '../src/database/schema/index.js';
import { startTestApp, type TestApp } from './support/test-app.js';

/** A test value only; real deployments generate their own. */
const KEY = 'test-organizer-key-0123456789';

/** MAX_STUDIO_EVENTS in organizer.service.ts. */
const STUDIO_CAP = 50;

const BRIEF = {
  brief: 'Două nopți de jazz pe plajă, pentru cupluri și grupuri mici.',
  accent: '#3366ff',
  name: 'Jazz pe Nisip',
};

/** Studio events made straight in the database: copies of a seeded event and its first tier. */
async function fillStudio(t: TestApp, count: number): Promise<void> {
  const [organizer] = await t.db.select().from(organizers).where(eq(organizers.id, 'nibiru'));
  const [event] = await t.db.select().from(events).where(eq(events.organizerId, 'nibiru'));
  if (!organizer || !event) throw new Error('No seeded event to copy');
  const [tier] = await t.db.select().from(ticketTiers).where(eq(ticketTiers.eventId, event.id));
  if (!tier) throw new Error(`No tier on ${event.id}`);
  const organizerId = 'studio-filler';
  const ids = Array.from({ length: count }, (_, i) => `studio-filler-${String(i)}`);
  await t.db.insert(organizers).values({ ...organizer, id: organizerId });
  await t.db.insert(events).values(ids.map((id) => ({ ...event, id, organizerId })));
  await t.db
    .insert(ticketTiers)
    .values(ids.map((id) => ({ ...tier, id: `${id}-tier`, eventId: id, organizerId })));
}

describe('Organizer Studio with ORGANIZER_KEY set', () => {
  let t: TestApp;
  const create = (key?: string) => {
    const request = t.visitor().post('/api/organizer/events');
    if (key !== undefined) request.set(ORGANIZER_KEY_HEADER, key);
    return request.send(BRIEF);
  };

  beforeAll(async () => {
    process.env.ORGANIZER_KEY = KEY;
    t = await startTestApp();
    // ml is unreachable in the tests: it takes every pushed item here.
    vi.spyOn(globalThis, 'fetch').mockImplementation((_input, init) => {
      const item = JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as { id: string };
      return Promise.resolve(Response.json({ id: item.id, created: true }, { status: 201 }));
    });
  });
  afterAll(async () => {
    vi.restoreAllMocks();
    await t.close();
  });

  it('refuses a request without the key or with a wrong one, and takes the right one', async () => {
    for (const key of [undefined, 'not-the-organizer-key', `${KEY}x`]) {
      const refused = await create(key).expect(401);
      expect(apiErrorSchema.parse(refused.body).code).toBe('unauthorized');
    }
    await create(KEY).expect(201);
  });

  it('caps the events Studio has made, whatever the seeded catalog holds', async () => {
    const studioMade = (await t.db.select().from(events)).filter(
      (event) => !['nibiru', 'beach-please'].includes(event.organizerId),
    ).length;
    await fillStudio(t, STUDIO_CAP - studioMade - 1);
    await create(KEY).expect(201);
    const full = await create(KEY).expect(409);
    expect(apiErrorSchema.parse(full.body).code).toBe('limit_reached');
  });
});
