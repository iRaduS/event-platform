import { randomUUID } from 'node:crypto';
import { holdSchema } from '@eps/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { activeHolds, ageHold, available, holdStatus, setStock } from './support/inventory.js';
import { startTestApp, type TestApp } from './support/test-app.js';

const TIER = 'rock-days-2027-vip';
const HOLD_SECONDS = 10 * 60;

/** POST /holds again from the same session: a reload, or a changed quantity on the same tier. */
describe('POST /api/holds for a tier the session already holds', () => {
  let t: TestApp;
  const hold = async (session: string, tierId = TIER, qty = 1) => {
    const response = await t.visitor(session).post('/api/holds').send({ tierId, qty }).expect(201);
    return holdSchema.parse(response.body);
  };

  beforeAll(async () => {
    t = await startTestApp();
  });
  afterAll(async () => {
    await t.close();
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
});
