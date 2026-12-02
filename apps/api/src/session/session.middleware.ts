import { randomUUID } from 'node:crypto';
import { uuidSchema } from '@eps/contracts';
import { Injectable, type NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { parseCookie } from 'cookie';
import type { NextFunction, Request, Response } from 'express';
import type { Env } from '../config/env.schema.js';
import { ApiException } from '../errors/api.exception.js';

export const SESSION_COOKIE = 'eps_sid';

const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** The app's own calls (`same-origin`) and a URL typed by the person (`none`). */
const OWN_FETCH_SITES = new Set(['same-origin', 'none']);

/**
 * Browsers say where a request comes from in Sec-Fetch-Site. A write sent from another site would
 * ride on the session cookie, so it is refused. Clients without the header (curl, scripts, old
 * browsers) pass; for those browsers the SameSite=Lax cookie remains the defence.
 */
function isCrossSiteWrite(req: Request): boolean {
  const site = req.get('sec-fetch-site');
  return WRITE_METHODS.has(req.method) && site !== undefined && !OWN_FETCH_SITES.has(site);
}

/** Anonymous per-browser session: profile, holds and passport hang off this id. No account. */
@Injectable()
export class SessionMiddleware implements NestMiddleware<Request, Response> {
  private readonly alwaysSecure: boolean;

  constructor(config: ConfigService<Env, true>) {
    this.alwaysSecure = config.get('COOKIE_SECURE', { infer: true });
  }

  use(req: Request, res: Response, next: NextFunction): void {
    // Same answer as the bot checks, and no session is minted for the refused request.
    if (isCrossSiteWrite(req)) throw new ApiException('forbidden', 'This request was blocked');
    const existing = uuidSchema.safeParse(parseCookie(req.headers.cookie ?? '')[SESSION_COOKIE]);
    if (existing.success) {
      req.sessionId = existing.data;
    } else {
      req.sessionId = randomUUID();
      res.cookie(SESSION_COOKIE, req.sessionId, {
        httpOnly: true,
        sameSite: 'lax',
        // `req.secure` alone misses HTTPS ended at an untrusted proxy; COOKIE_SECURE covers it.
        secure: this.alwaysSecure || req.secure,
        path: '/',
        maxAge: SESSION_MAX_AGE_MS,
      });
    }
    next();
  }
}
