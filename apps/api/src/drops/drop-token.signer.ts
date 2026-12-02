import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { DROP_TOKEN_TTL_SECONDS, type DropTokenResponse } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { SharedStore } from '../shared-state/shared-store.js';

const SHARED_KEY = 'drop-token:key';
/** How long an instance signs with the shared key it read before reading it again. */
const SHARED_KEY_REFRESH_MS = 60_000;

/**
 * `<expiry>.<HMAC-SHA256(session, tier, expiry)>`: stateless, so any instance can check it, and
 * bound to one session and one tier, so a token cannot be shared or replayed elsewhere.
 * Holding a drop tier without one means skipping the queue this token stands for.
 */
@Injectable()
export class DropTokenSigner {
  private readonly secret: Buffer | undefined;
  private key = randomBytes(32);
  private keyReadAt = 0;

  constructor(
    config: ConfigService<Env, true>,
    private readonly store: SharedStore,
  ) {
    const secret = config.get('DROP_TOKEN_SECRET', { infer: true });
    this.secret = secret === undefined ? undefined : Buffer.from(secret);
  }

  async issue(sessionId: string, tierId: string): Promise<DropTokenResponse> {
    const expiresAt = Math.floor(Date.now() / 1000) + DROP_TOKEN_TTL_SECONDS;
    const signature = this.sign(await this.signingKey(), sessionId, tierId, expiresAt);
    return {
      token: `${expiresAt}.${signature}`,
      expiresAt: new Date(expiresAt * 1000).toISOString(),
    };
  }

  async verify(token: string | undefined, sessionId: string, tierId: string): Promise<boolean> {
    const [expiry = '', signature = ''] = token?.split('.') ?? [];
    const expiresAt = Number(expiry);
    if (!Number.isSafeInteger(expiresAt) || expiresAt * 1000 <= Date.now()) return false;
    const key = await this.signingKey();
    const expected = Buffer.from(this.sign(key, sessionId, tierId, expiresAt));
    const given = Buffer.from(signature);
    return given.length === expected.length && timingSafeEqual(given, expected);
  }

  /**
   * DROP_TOKEN_SECRET when set. Otherwise one random key for every instance: each offers its own
   * and keeps whichever the store holds, so the first one wins and, after a Redis restart, the
   * key already in use is offered back. Without Redis, or while it errs, the process's own key:
   * its tokens then verify only on the instance that issued them, as with one instance.
   */
  private async signingKey(): Promise<Buffer> {
    if (this.secret) return this.secret;
    if (Date.now() - this.keyReadAt < SHARED_KEY_REFRESH_MS) return this.key;
    try {
      await this.store.setIfAbsent(SHARED_KEY, this.key.toString('base64url'));
      const shared = await this.store.get(SHARED_KEY);
      if (shared !== null) this.key = Buffer.from(shared, 'base64url');
      this.keyReadAt = Date.now();
    } catch {
      // Signs with the key it has; the next call asks the store again.
    }
    return this.key;
  }

  private sign(key: Buffer, sessionId: string, tierId: string, expiresAt: number): string {
    return createHmac('sha256', key)
      .update(`${sessionId}:${tierId}:${expiresAt}`)
      .digest('base64url');
  }
}
