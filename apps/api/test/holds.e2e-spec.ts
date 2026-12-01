import { randomUUID } from 'node:crypto';
import { apiErrorSchema, holdSchema } from '@eps/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HoldExpiryJob } from '../src/holds/hold-expiry.job.js';
import {
  activeHeldTickets,
  ageHold,
  available,
  holdStatus,
  setStock,
} from './support/inventory.js';
import { startTestApp, type TestApp } from './support/test-app.js';

const TIER = 'rock-days-2027-vip';
const HOLD_SECONDS = 10 * 60;

describe('POST /api/holds and the hold lifecycle', () => {
  let t: TestApp;
  const hold = async (session: string, tierId = TIER, qty = 1) => {
    const response = await t.visitor(session).post('/api/holds').send({ tierId, qty }).expect(201);
    return holdSchema.parse(response.body);
  };
  const errorCode = (body: unknown) => apiErrorSchema.parse(body).code;

  beforeAll(async () => {
    t = await startTestApp();
  });
  afterAll(async () => {
    await t.close();
  });

  it('sells exactly 10 tickets to 50 parallel holds and leaves available at 0', async () => {
    await setStock(t.db, TIER, 10);
    const responses = await Promise.all(
      Array.from({ length: 50 }, () =>
        t.visitor().post('/api/holds').send({ tierId: TIER, qty: 1 }),
      ),
    );
    const created = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);
    expect(created).toHaveLength(10);
    expect(conflicts).toHaveLength(40);
    expect(conflicts.map((r) => errorCode(r.body))).toEqual(Array(40).fill('sold_out'));
    expect(await available(t.db, TIER)).toBe(0);
    expect(await activeHeldTickets(t.db, TIER)).toBe(10);
  });

  it('holds for ten minutes by the database clock and refuses more than six tickets', async () => {
    await setStock(t.db, TIER, 20);
    const created = await hold(randomUUID(), TIER, 6);
    const secondsLeft = (Date.parse(created.expiresAt) - Date.now()) / 1000;
    expect(secondsLeft).toBeGreaterThan(HOLD_SECONDS - 30);
    expect(secondsLeft).toBeLessThanOrEqual(HOLD_SECONDS + 30);
    const tooMany = await t.visitor().post('/api/holds').send({ tierId: TIER, qty: 7 }).expect(400);
    expect(errorCode(tooMany.body)).toBe('validation_failed');
  });

  it('answers not_found for another session’s hold on extend, release and order', async () => {
    await setStock(t.db, TIER, 5);
    const owner = randomUUID();
    const { holdId } = await hold(owner);
    const stranger = t.visitor();
    const order = {
      holdId,
      holders: [{ name: 'Ana' }],
      paymentPlan: 'full',
      paymentMethod: 'card',
    };
    const attempts = [
      await stranger.post(`/api/holds/${holdId}/extend`),
      await stranger.delete(`/api/holds/${holdId}`),
      await stranger.post('/api/orders').set('Idempotency-Key', randomUUID()).send(order),
    ];
    expect(attempts.map((r) => [r.status, errorCode(r.body)])).toEqual(
      Array(3).fill([404, 'not_found']),
    );
    expect(await holdStatus(t.db, holdId)).toBe('active');
    expect(await available(t.db, TIER)).toBe(4);
  });

  it('extends a hold once, by five minutes', async () => {
    await setStock(t.db, TIER, 5);
    const session = randomUUID();
    const created = await hold(session);
    const first = await t.visitor(session).post(`/api/holds/${created.holdId}/extend`).expect(200);
    const extended = holdSchema.parse(first.body);
    expect(extended.extended).toBe(true);
    expect(Date.parse(extended.expiresAt) - Date.parse(created.expiresAt)).toBe(5 * 60 * 1000);
    const second = await t.visitor(session).post(`/api/holds/${created.holdId}/extend`).expect(409);
    expect(errorCode(second.body)).toBe('already_extended');
  });

  it('releases a hold, returns its tickets, and stays idempotent', async () => {
    await setStock(t.db, TIER, 5);
    const session = randomUUID();
    const { holdId } = await hold(session, TIER, 3);
    expect(await available(t.db, TIER)).toBe(2);
    await t.visitor(session).delete(`/api/holds/${holdId}`).expect(204);
    await t.visitor(session).delete(`/api/holds/${holdId}`).expect(204);
    expect(await available(t.db, TIER)).toBe(5);
    expect(await holdStatus(t.db, holdId)).toBe('released');
  });

  it('expires overdue holds and returns their tickets exactly once', async () => {
    await setStock(t.db, TIER, 6);
    const session = randomUUID();
    const overdue = [await hold(session, TIER, 2), await hold(session, TIER, 1)];
    const fresh = await hold(session, TIER, 1);
    for (const { holdId } of overdue) await ageHold(t.db, holdId, HOLD_SECONDS + 1);
    expect(await available(t.db, TIER)).toBe(2);

    const job = t.app.get(HoldExpiryJob);
    await Promise.all([job.sweep(), job.sweep()]);
    await job.sweep();

    expect(await available(t.db, TIER)).toBe(5);
    expect(await holdStatus(t.db, fresh.holdId)).toBe('active');
    for (const { holdId } of overdue) expect(await holdStatus(t.db, holdId)).toBe('expired');
    const late = await t.visitor(session).post(`/api/holds/${fresh.holdId}/extend`).expect(200);
    expect(holdSchema.parse(late.body).extended).toBe(true);
  });
});
