import { randomUUID } from 'node:crypto';
import { apiErrorSchema, dropTokenResponseSchema, holdSchema } from '@eps/contracts';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { holds, ticketTiers } from '../src/database/schema/index.js';
import { HoldExpiryJob } from '../src/holds/hold-expiry.job.js';
import {
  activeHeldTickets,
  activeHolds,
  ageHold,
  available,
  holdStatus,
  setStock,
} from './support/inventory.js';
import { startTestApp, type TestApp, type Visitor } from './support/test-app.js';

const TIER = 'rock-days-2027-vip';
const OTHER_TIER = 'rock-days-2027-acces-general';
const DROP_TIER = 'nebula-x-2027-ultra-vip';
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
    // The server's clock comes with it, so a client can count down on server time.
    const serverNow = Date.parse(created.serverNow ?? '');
    expect(Date.parse(created.expiresAt) - serverNow).toBe(HOLD_SECONDS * 1000);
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
    expect(Date.parse(extended.serverNow ?? '')).toBeGreaterThanOrEqual(
      Date.parse(created.serverNow ?? ''),
    );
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
    const overdue = [await hold(randomUUID(), TIER, 2), await hold(randomUUID(), TIER, 1)];
    const session = randomUUID();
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

  it('keeps sweeping the other tiers when one tier cannot take its tickets back', async () => {
    await setStock(t.db, TIER, 5);
    await setStock(t.db, OTHER_TIER, 5);
    const healthy = await hold(randomUUID(), TIER, 2);
    const broken = await hold(randomUUID(), OTHER_TIER, 2);
    for (const { holdId } of [healthy, broken]) await ageHold(t.db, holdId, HOLD_SECONDS + 1);
    // Returning 2 tickets to a tier whose capacity is now 3 would break CHECK (available <= capacity).
    await t.db.update(ticketTiers).set({ capacity: 3 }).where(eq(ticketTiers.id, OTHER_TIER));

    await t.app.get(HoldExpiryJob).sweep();

    expect(await holdStatus(t.db, healthy.holdId)).toBe('expired');
    expect(await available(t.db, TIER)).toBe(5);
    expect(await holdStatus(t.db, broken.holdId)).toBe('active');
    expect(await available(t.db, OTHER_TIER)).toBe(3);
    await t.db.delete(holds).where(eq(holds.id, broken.holdId));
  });

  it('replaces a session’s hold on the same tier, returning its tickets before taking new ones', async () => {
    await setStock(t.db, TIER, 5);
    const session = randomUUID();
    const first = await hold(session, TIER, 2);
    expect(await available(t.db, TIER)).toBe(3);
    const second = await hold(session, TIER, 4);
    expect(await holdStatus(t.db, first.holdId)).toBe('released');
    expect(await available(t.db, TIER)).toBe(1);
    expect(await activeHolds(t.db, session, TIER)).toBe(1);

    // Too many even with its own tickets back: refused, and the hold it has stays.
    await hold(randomUUID(), TIER, 1);
    const refused = await t.visitor(session).post('/api/holds').send({ tierId: TIER, qty: 5 });
    expect([refused.status, errorCode(refused.body)]).toEqual([409, 'sold_out']);
    expect(await holdStatus(t.db, second.holdId)).toBe('active');
    expect(await available(t.db, TIER)).toBe(0);
  });

  it('lets one session hold different tiers at once', async () => {
    await setStock(t.db, TIER, 5);
    await setStock(t.db, OTHER_TIER, 5);
    const session = randomUUID();
    const vip = await hold(session, TIER, 2);
    const general = await hold(session, OTHER_TIER, 3);
    expect(await holdStatus(t.db, vip.holdId)).toBe('active');
    expect(await holdStatus(t.db, general.holdId)).toBe('active');
    expect([await available(t.db, TIER), await available(t.db, OTHER_TIER)]).toEqual([3, 2]);
  });

  it('keeps one active hold per session under a burst of parallel holds, never overselling', async () => {
    await setStock(t.db, TIER, 6);
    const session = randomUUID();
    const send = (visitor: Visitor, qty: number) =>
      visitor.post('/api/holds').send({ tierId: TIER, qty });
    const responses = await Promise.all([
      ...Array.from({ length: 8 }, (_, i) => send(t.visitor(session), 1 + (i % 2))),
      ...Array.from({ length: 4 }, () => send(t.visitor(), 1)),
    ]);
    // The session's holds ran one at a time, each reusing or replacing the one before it; the
    // others fit beside the last.
    expect(responses.map((r) => r.status)).toEqual(Array(12).fill(201));
    const created = responses.map((r) => holdSchema.parse(r.body));
    const unique = [...new Map(created.map((h) => [h.holdId, h])).values()];
    const statuses = await Promise.all(unique.map(({ holdId }) => holdStatus(t.db, holdId)));
    const stillHeld = unique.filter((_, i) => statuses[i] === 'active');
    expect(stillHeld).toHaveLength(5);
    expect(await activeHolds(t.db, session, TIER)).toBe(1);
    const heldTickets = stillHeld.reduce((sum, { qty }) => sum + qty, 0);
    expect(heldTickets + (await available(t.db, TIER))).toBe(6);
  });

  it('gives a repeated hold back unchanged, deadline included, moving no stock', async () => {
    await setStock(t.db, TIER, 5);
    const session = randomUUID();
    const first = await hold(session, TIER, 2);
    const again = await hold(session, TIER, 2);
    expect(again).toMatchObject({
      holdId: first.holdId,
      expiresAt: first.expiresAt,
      extended: false,
      qty: 2,
    });
    expect(Date.parse(again.serverNow ?? '')).toBeGreaterThanOrEqual(
      Date.parse(first.serverNow ?? ''),
    );
    expect(await available(t.db, TIER)).toBe(3);
    expect(await activeHolds(t.db, session, TIER)).toBe(1);
  });

  it('keeps the deadline and the extension when the quantity changes', async () => {
    await setStock(t.db, TIER, 6);
    const session = randomUUID();
    const first = await hold(session, TIER, 2);
    const extendedAt = await t.visitor(session).post(`/api/holds/${first.holdId}/extend`);
    const { expiresAt } = holdSchema.parse(extendedAt.body);
    const more = await hold(session, TIER, 3);
    expect(more.holdId).not.toBe(first.holdId);
    expect(more).toMatchObject({ expiresAt, extended: true, qty: 3 });
    expect(await holdStatus(t.db, first.holdId)).toBe('released');
    const fewer = await hold(session, TIER, 1);
    expect(fewer).toMatchObject({ expiresAt, extended: true, qty: 1 });
    expect(await available(t.db, TIER)).toBe(5);
    await t.visitor(session).post(`/api/holds/${fewer.holdId}/extend`).expect(409);
  });

  it('starts a fresh ten minutes when the session’s hold is overdue but not yet swept', async () => {
    await setStock(t.db, TIER, 5);
    const session = randomUUID();
    const first = await hold(session, TIER, 2);
    await ageHold(t.db, first.holdId, HOLD_SECONDS + 1);
    const fresh = await hold(session, TIER, 2);
    expect(fresh.holdId).not.toBe(first.holdId);
    expect(fresh.extended).toBe(false);
    expect(Date.parse(fresh.expiresAt) - Date.parse(fresh.serverNow ?? '')).toBe(
      HOLD_SECONDS * 1000,
    );
    expect(await holdStatus(t.db, first.holdId)).toBe('released');
    expect(await available(t.db, TIER)).toBe(3);
  });

  it('admits a drop tier only with this session’s fresh drop token, and blocks the honeypot', async () => {
    await setStock(t.db, DROP_TIER, 5);
    const session = randomUUID();
    const tokenOf = async (owner: string) => {
      const issued = await t.visitor(owner).post(`/api/drops/${DROP_TIER}/token`).expect(200);
      return dropTokenResponseSchema.parse(issued.body).token;
    };
    const attempt = (dropToken?: string, website?: string) =>
      t.visitor(session).post('/api/holds').send({ tierId: DROP_TIER, qty: 1, dropToken, website });

    const blocked = [
      await attempt(),
      await attempt(await tokenOf(randomUUID())),
      await attempt(`${Math.floor(Date.now() / 1000) + 60}.forged`),
      await attempt(await tokenOf(session), 'https://bot.example'),
    ];
    expect(blocked.map((r) => [r.status, errorCode(r.body)])).toEqual(
      Array(4).fill([403, 'forbidden']),
    );
    await attempt(await tokenOf(session)).expect(201);
    await t.visitor(session).post(`/api/drops/${TIER}/token`).expect(404);
    expect(await available(t.db, DROP_TIER)).toBe(4);
  });
});
