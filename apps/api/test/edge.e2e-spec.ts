import { randomUUID } from 'node:crypto';
import { apiErrorSchema } from '@eps/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp, type TestApp } from './support/test-app.js';

/** The default per-session limit of a route without its own (rate-limit.module.ts). */
const DEFAULT_PER_SESSION = 120;

describe('guards on every API route', () => {
  let t: TestApp;
  const statuses = async (send: () => PromiseLike<{ status: number }>, times: number) => {
    const seen: number[] = [];
    for (let i = 0; i < times; i += 1) seen.push((await send()).status);
    return seen;
  };

  beforeAll(async () => {
    t = await startTestApp();
  });
  afterAll(async () => {
    await t.close();
  });

  it('rate-limits a route without its own limit per session, and never the health check', async () => {
    const session = randomUUID();
    const passport = () => t.visitor(session).get('/api/passport');
    const allowed = await statuses(passport, DEFAULT_PER_SESSION);
    expect(allowed).toEqual(Array(DEFAULT_PER_SESSION).fill(200));
    const limited = await passport().expect(429);
    expect(apiErrorSchema.parse(limited.body).code).toBe('rate_limited');
    await t.visitor().get('/api/passport').expect(200);

    const health = await statuses(() => t.visitor(session).get('/api/health'), 130);
    expect(health).toEqual(Array(130).fill(200));
  });

  it('keeps the stricter limit of the routes that set one, counted once per call', async () => {
    const session = randomUUID();
    const hold = () => t.visitor(session).post('/api/holds').send({});
    expect(await statuses(hold, 10)).toEqual(Array(10).fill(400));
    await hold().expect(429);
  });
});
