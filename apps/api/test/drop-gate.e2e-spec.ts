import { randomUUID } from 'node:crypto';
import { apiErrorSchema, healthResponseSchema, holdSchema } from '@eps/contracts';
import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { InventoryRepository } from '../src/holds/inventory.repository.js';
import { available, setStock } from './support/inventory.js';
import { startTestApp, type TestApp } from './support/test-app.js';

const TIER = 'rock-days-2027-vip';
const OTHER_TIER = 'rock-days-2027-acces-general';
const SOLD_OUT_TTL_MS = 2_000;

/** The same app on a real Redis: the sold-out flag, the holder's marker, and Redis going away. */
describe('the drop gate on Redis', () => {
  let t: TestApp;
  let redis: StartedRedisContainer;
  const errorCode = (body: unknown) => apiErrorSchema.parse(body).code;
  const attempt = (session: string, tierId: string, qty = 1) =>
    t.visitor(session).post('/api/holds').send({ tierId, qty });
  const hold = async (session: string, tierId: string, qty = 1) =>
    holdSchema.parse((await attempt(session, tierId, qty).expect(201)).body);
  const spyOnReserve = () => vi.spyOn(t.app.get(InventoryRepository), 'reserve');

  // Two containers, one after the other: twice the usual hook time.
  beforeAll(async () => {
    redis = await new RedisContainer('redis:8.12-alpine').start();
    process.env.REDIS_URL = redis.getConnectionUrl();
    t = await startTestApp();
  }, 360_000);
  afterAll(async () => {
    await t.close();
    await redis.stop().catch(() => undefined);
  });

  it('answers late buyers 409 without Postgres, and lets the holder reload and change', async () => {
    const health = await t.visitor().get('/api/health').expect(200);
    expect(healthResponseSchema.parse(health.body).redis).toBe('ok');
    await setStock(t.db, TIER, 2);
    const holder = randomUUID();
    const held = await hold(holder, TIER, 2);
    const reserve = spyOnReserve();

    const late = await attempt(randomUUID(), TIER);
    expect([late.status, errorCode(late.body)]).toEqual([409, 'sold_out']);
    expect(reserve).not.toHaveBeenCalled();

    const again = await hold(holder, TIER, 2);
    expect(again).toMatchObject({ holdId: held.holdId, expiresAt: held.expiresAt });
    const fewer = await hold(holder, TIER, 1);
    expect(fewer.expiresAt).toBe(held.expiresAt);
    expect(reserve).toHaveBeenCalledTimes(2);
    reserve.mockRestore();
  });

  it('offers released tickets again once the flag has run out', async () => {
    await setStock(t.db, OTHER_TIER, 1);
    const holder = randomUUID();
    const { holdId } = await hold(holder, OTHER_TIER);
    await t.visitor(holder).delete(`/api/holds/${holdId}`).expect(204);
    expect(await available(t.db, OTHER_TIER)).toBe(1);
    await new Promise((resolve) => setTimeout(resolve, SOLD_OUT_TTL_MS + 200));
    await hold(randomUUID(), OTHER_TIER);
  });

  it('fails open when Redis is unreachable: holds, the catalog and Nova still answer', async () => {
    await setStock(t.db, TIER, 1);
    await hold(randomUUID(), TIER);
    await redis.stop();
    const reserve = spyOnReserve();

    const late = await attempt(randomUUID(), TIER);
    expect([late.status, errorCode(late.body)]).toEqual([409, 'sold_out']);
    expect(reserve).toHaveBeenCalledOnce();
    await setStock(t.db, TIER, 1);
    await hold(randomUUID(), TIER);
    await t.visitor().get('/api/events').expect(200);
    const nova = await t
      .visitor()
      .post('/api/agent/stream')
      .send({ message: 'Ce e weekendul ăsta?', locale: 'ro', context: { route: '/universe' } })
      .buffer(true)
      .expect(200);
    expect(nova.text).toContain('"mode":"demo"');
    const health = await t.visitor().get('/api/health').expect(200);
    expect(healthResponseSchema.parse(health.body)).toMatchObject({ db: 'ok', redis: 'down' });
    reserve.mockRestore();
  });
});
