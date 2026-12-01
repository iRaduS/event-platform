import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { DROP_TOKEN_TTL_SECONDS, type DropTokenResponse } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';

/**
 * `<expiry>.<HMAC-SHA256(session, tier, expiry)>`: stateless, so any instance can check it, and
 * bound to one session and one tier, so a token cannot be shared or replayed elsewhere.
 * Holding a drop tier without one means skipping the queue this token stands for.
 */
@Injectable()
export class DropTokenSigner {
  private readonly key: Buffer;

  constructor(config: ConfigService<Env, true>) {
    const secret = config.get('DROP_TOKEN_SECRET', { infer: true });
    this.key = secret === undefined ? randomBytes(32) : Buffer.from(secret);
  }

  issue(sessionId: string, tierId: string): DropTokenResponse {
    const expiresAt = Math.floor(Date.now() / 1000) + DROP_TOKEN_TTL_SECONDS;
    return {
      token: `${expiresAt}.${this.sign(sessionId, tierId, expiresAt)}`,
      expiresAt: new Date(expiresAt * 1000).toISOString(),
    };
  }

  verify(token: string | undefined, sessionId: string, tierId: string): boolean {
    const [expiry = '', signature = ''] = token?.split('.') ?? [];
    const expiresAt = Number(expiry);
    if (!Number.isSafeInteger(expiresAt) || expiresAt * 1000 <= Date.now()) return false;
    const expected = Buffer.from(this.sign(sessionId, tierId, expiresAt));
    const given = Buffer.from(signature);
    return given.length === expected.length && timingSafeEqual(given, expected);
  }

  private sign(sessionId: string, tierId: string, expiresAt: number): string {
    return createHmac('sha256', this.key)
      .update(`${sessionId}:${tierId}:${expiresAt}`)
      .digest('base64url');
  }
}
