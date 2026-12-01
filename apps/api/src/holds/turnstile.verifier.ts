import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import type { Env } from '../config/env.schema.js';

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TIMEOUT_MS = 3_000;

const siteverifyResponseSchema = z.object({ success: z.boolean() });

/**
 * Cloudflare Turnstile, only when TURNSTILE_SECRET is set: without it (demo, offline) every
 * request passes. With it, a missing token, a failed check or an unreachable Cloudflare blocks.
 */
@Injectable()
export class TurnstileVerifier {
  private readonly logger = new Logger(TurnstileVerifier.name);
  private readonly secret: string | undefined;

  constructor(config: ConfigService<Env, true>) {
    this.secret = config.get('TURNSTILE_SECRET', { infer: true });
  }

  async verify(token: string | undefined, remoteIp: string | undefined): Promise<boolean> {
    if (this.secret === undefined) return true;
    if (!token) return false;
    const form = new URLSearchParams({ secret: this.secret, response: token });
    if (remoteIp) form.set('remoteip', remoteIp);
    try {
      const response = await fetch(SITEVERIFY_URL, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      return siteverifyResponseSchema.parse(await response.json()).success;
    } catch (error) {
      this.logger.warn(`Turnstile check failed, blocking: ${String(error)}`);
      return false;
    }
  }
}
