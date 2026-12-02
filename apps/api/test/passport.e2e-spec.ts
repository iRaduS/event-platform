import { randomUUID } from 'node:crypto';
import { holdSchema, passportResponseSchema, type StampId } from '@eps/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ageHold, setStock } from './support/inventory.js';
import { startTestApp, type TestApp } from './support/test-app.js';

const TIER = 'rock-days-2027-acces-general';

describe('GET /api/passport and the stamps holds and orders earn', () => {
  let t: TestApp;
  const passportOf = async (session: string) => {
    const response = await t.visitor(session).get('/api/passport').expect(200);
    return passportResponseSchema.parse(response.body);
  };
  const earned = async (session: string): Promise<StampId[]> =>
    (await passportOf(session)).stamps.filter((stamp) => stamp.earnedAt !== null).map((s) => s.id);
  const hold = async (session: string, qty: number) => {
    const response = await t.visitor(session).post('/api/holds').send({ tierId: TIER, qty });
    const { holdId } = holdSchema.parse(response.body);
    await ageHold(t.db, holdId, 5);
    return holdId;
  };
  const pay = (session: string, holdId: string, names: string[], simulateFailure?: boolean) =>
    t
      .visitor(session)
      .post('/api/orders')
      .set('Idempotency-Key', randomUUID())
      .send({
        holdId,
        holders: names.map((name) => ({ name })),
        paymentPlan: 'full',
        paymentMethod: 'card',
        simulateFailure,
      });

  beforeAll(async () => {
    t = await startTestApp();
    await setStock(t.db, TIER, 50);
  });
  afterAll(async () => {
    await t.close();
  });

  it('starts with five unearned stamps at level 1', async () => {
    const passport = await passportOf(randomUUID());
    expect(passport.stamps.map((stamp) => [stamp.id, stamp.earnedAt])).toEqual([
      ['landing', null],
      ['universe', null],
      ['flight_plan', null],
      ['crew', null],
      ['boarding', null],
    ]);
    expect(passport.level).toBe(1);
  });

  it('earns crew for a hold of two or more, not for one ticket', async () => {
    const solo = randomUUID();
    await hold(solo, 1);
    expect(await earned(solo)).toEqual([]);
    const group = randomUUID();
    await hold(group, 2);
    expect(await earned(group)).toEqual(['crew']);
  });

  it('earns boarding when the order is placed, and nothing for a failed payment', async () => {
    const session = randomUUID();
    const holdId = await hold(session, 1);
    await pay(session, holdId, ['Ana Pop'], true).expect(402);
    expect(await earned(session)).toEqual([]);
    await pay(session, holdId, ['Ana Pop']).expect(201);
    expect(await earned(session)).toEqual(['boarding']);
  });

  it('levels up from the stamps the server recorded', async () => {
    const session = randomUUID();
    const holdId = await hold(session, 2);
    await pay(session, holdId, ['Ana Pop', 'Dan Pop']).expect(201);
    expect((await passportOf(session)).level).toBe(2);
    await t.visitor(session).get('/api/weather?eventId=rock-days-2027').expect(200);
    const passport = await passportOf(session);
    expect(passport.level).toBe(3);
    expect(passport.stamps.find((stamp) => stamp.id === 'flight_plan')?.earnedAt).not.toBeNull();
  });
});
