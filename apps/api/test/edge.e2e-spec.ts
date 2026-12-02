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

  it('refuses a write from another site without minting a session, and lets the app’s own through', async () => {
    const like = { itemId: 'galaxia-2027', kind: 'like' };
    const from = (site: string) =>
      t.newcomer().post('/api/interactions').set('Sec-Fetch-Site', site).send(like);
    for (const site of ['cross-site', 'same-site']) {
      const refused = await from(site).expect(403);
      expect(apiErrorSchema.parse(refused.body).code).toBe('forbidden');
      expect(refused.headers['set-cookie']).toBeUndefined();
    }
    await from('same-origin').expect(204);
    await from('none').expect(204);
    await t.newcomer().post('/api/interactions').send(like).expect(204);
    await t.newcomer().get('/api/passport').set('Sec-Fetch-Site', 'cross-site').expect(200);
  });

  it('takes JSON bodies only', async () => {
    const form = await t
      .visitor()
      .post('/api/interactions')
      .type('form')
      .send('itemId=galaxia-2027&kind=like')
      .expect(400);
    expect(apiErrorSchema.parse(form.body).code).toBe('validation_failed');
  });

  it('sends the security headers outside and inside /api, without HSTS over plain HTTP', async () => {
    const api = await t.newcomer().get('/api/events').expect(200);
    const csp = String(api.headers['content-security-policy']);
    for (const directive of [
      "default-src 'self'",
      "script-src 'self';",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ]) {
      expect(csp).toContain(directive);
    }
    expect(csp).not.toMatch(/upgrade-insecure-requests|unsafe-eval|\*/);
    // ServeStatic serves nothing under the testing module, so `/` ends in Express's own 404, which
    // sets a stricter CSP of its own; the other headers still apply.
    const page = await t.newcomer().get('/');
    for (const { headers } of [page, api]) {
      expect(headers).toMatchObject({
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'DENY',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'cross-origin-opener-policy': 'same-origin',
      });
      expect(headers['permissions-policy']).toContain('camera=()');
      expect(headers['strict-transport-security']).toBeUndefined();
    }
  });
});
