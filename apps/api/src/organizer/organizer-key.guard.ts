import { createHash, timingSafeEqual } from 'node:crypto';
import { ORGANIZER_KEY_HEADER } from '@eps/contracts';
import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { Env } from '../config/env.schema.js';
import { ApiException } from '../errors/api.exception.js';

/** Equal-length digests, so the comparison takes the same time whatever was sent. */
const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * With ORGANIZER_KEY set, Studio answers only requests that carry it; unset, Studio stays open,
 * as a local run needs. Runs after the rate-limit guard, so guesses are throttled too.
 */
@Injectable()
export class OrganizerKeyGuard implements CanActivate {
  private readonly expected: Buffer | undefined;

  constructor(config: ConfigService<Env, true>) {
    const key = config.get('ORGANIZER_KEY', { infer: true });
    this.expected = key === undefined ? undefined : digest(key);
  }

  canActivate(context: ExecutionContext): boolean {
    if (!this.expected) return true;
    const sent = context.switchToHttp().getRequest<Request>().get(ORGANIZER_KEY_HEADER);
    if (sent !== undefined && timingSafeEqual(digest(sent), this.expected)) return true;
    throw new ApiException(
      'unauthorized',
      sent === undefined ? 'Organizer Studio needs the organizer key' : 'Wrong organizer key',
    );
  }
}
