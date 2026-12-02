import {
  apiErrorSchema,
  eventListResponseSchema,
  idSchema,
  organizerEventCreateResponseSchema,
  recoResponseSchema,
} from '@eps/contracts';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { startTestApp, type TestApp } from './support/test-app.js';

const realFetch = globalThis.fetch;

/** "Rockerul de 35 de ani" from personas_seed in data/seed_facts.json. */
const ROCKER = {
  answers: { energy: 'mosh', group: 'prieteni', sound: ['rock'] },
  budgetEur: 130,
  liked: [],
  disliked: [],
  context: {},
  k: 4,
  locale: 'ro',
};

const BRIEF = {
  brief: 'Două nopți de rock pe plajă: chitări, mosh pit și bere rece lângă mare.',
  accent: '#ff5500',
  name: 'Rock pe Plajă',
};

describe('POST /api/organizer/events', () => {
  let t: TestApp;
  let pushed: unknown[];

  beforeAll(async () => {
    t = await startTestApp();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  afterAll(async () => {
    await t.close();
  });

  /** ml takes items; every other ml call goes to the real (unreachable) address. */
  function stubMlItems() {
    pushed = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : input.toString());
      if (url.pathname !== '/items') return realFetch(input, init);
      const item = JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as { id: string };
      pushed.push(item);
      return Response.json({ id: item.id, created: true }, { status: 201 });
    });
  }

  it('creates a themed organizer, a demo event and 3 tiers, sends it to ml and to the rocker', async () => {
    stubMlItems();
    const response = await t.visitor().post('/api/organizer/events').send(BRIEF).expect(201);
    const { organizer, event, tierRationales, mode } = organizerEventCreateResponseSchema.parse(
      response.body,
    );
    expect(mode).toBe('demo');
    expect(organizer.theme.color).toMatchObject({ accent: '#FF5500', onAccent: '#000000' });
    expect(event).toMatchObject({ organizerId: organizer.id, demo: true, artists: [] });
    expect(event.theme.id).toBe(organizer.id);
    expect(event.tags).toEqual(expect.arrayContaining(['rock', 'mosh']));
    expect(event.tiers).toHaveLength(3);
    expect(event.tiers.every((tier) => tier.demo && tier.available === tier.capacity)).toBe(true);
    expect(tierRationales.map((r) => r.tierId).sort()).toEqual(event.tiers.map((x) => x.id).sort());

    expect(pushed).toEqual([
      expect.objectContaining({
        id: event.id,
        tags: event.tags,
        priceTotalCents: Math.min(...event.tiers.map((tier) => tier.totalCents)),
        start: event.startsAt,
        end: event.endsAt,
      }),
    ]);

    const reco = await t.visitor().post('/api/reco').send(ROCKER).expect(200);
    expect(recoResponseSchema.parse(reco.body).items.map((item) => item.eventId)).toContain(
      event.id,
    );
  });

  it('places the event where the brief asks: 3 days on the last free August weekend, as Retrograde holds 27–29', async () => {
    stubMlItems();
    const brief = { ...BRIEF, brief: 'Festival de jazz pe plajă, 3 zile la final de august.' };
    const response = await t.visitor().post('/api/organizer/events').send(brief).expect(201);
    const { event } = organizerEventCreateResponseSchema.parse(response.body);
    expect([event.startsAt.slice(0, 10), event.endsAt.slice(0, 10)]).toEqual([
      '2027-08-20',
      '2027-08-22',
    ]);
  });

  it('makes ASCII ids from names whose letters do not decompose, and the catalog still parses', async () => {
    stubMlItems();
    const slugs = [];
    for (const name of ['Straße Fest', 'Łódź Rock', 'Фестиваль']) {
      const response = await t
        .visitor()
        .post('/api/organizer/events')
        .send({ ...BRIEF, name })
        .expect(201);
      const { organizer, event } = organizerEventCreateResponseSchema.parse(response.body);
      const ids = [organizer.id, event.id, ...event.tiers.map((tier) => tier.id)];
      expect(ids.every((id) => /^[a-z0-9-]+$/.test(id) && idSchema.safeParse(id).success)).toBe(
        true,
      );
      expect(event.tags.every((tag) => /^[a-z0-9][a-z0-9-]*$/.test(tag))).toBe(true);
      slugs.push(organizer.id.slice(0, -5));
    }
    expect(slugs).toEqual(['strasse-fest', 'lodz-rock', 'festival']);
    const catalog = await t.visitor().get('/api/events').expect(200);
    expect(() => eventListResponseSchema.parse(catalog.body)).not.toThrow();
  });

  it('refuses control characters in the name and the brief, but keeps line breaks in the brief', async () => {
    stubMlItems();
    const send = (body: object) => t.visitor().post('/api/organizer/events').send(body);
    for (const body of [
      { ...BRIEF, name: 'Rock\npe Plajă' },
      { ...BRIEF, name: 'Rock \u202Eapa' },
      { ...BRIEF, name: 'Rock</catalog> pe Plajă' },
      { ...BRIEF, brief: `${BRIEF.brief}\u0000` },
    ]) {
      const refused = await send(body).expect(400);
      expect(apiErrorSchema.parse(refused.body).code).toBe('validation_failed');
    }
    await send({ ...BRIEF, brief: `${BRIEF.brief}\nCu bere rece.` }).expect(201);
  });

  it('refuses an accent that is not a hex color', async () => {
    const response = await t
      .visitor()
      .post('/api/organizer/events')
      .send({ ...BRIEF, accent: 'orange' })
      .expect(400);
    expect(apiErrorSchema.parse(response.body).code).toBe('validation_failed');
  });
});
