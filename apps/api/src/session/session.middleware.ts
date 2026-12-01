import { randomUUID } from 'node:crypto';
import { uuidSchema } from '@eps/contracts';
import { Injectable, type NestMiddleware } from '@nestjs/common';
import { parseCookie } from 'cookie';
import type { NextFunction, Request, Response } from 'express';

export const SESSION_COOKIE = 'eps_sid';

const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** Anonymous per-browser session: profile, holds and passport hang off this id. No account. */
@Injectable()
export class SessionMiddleware implements NestMiddleware<Request, Response> {
  use(req: Request, res: Response, next: NextFunction): void {
    const existing = uuidSchema.safeParse(parseCookie(req.headers.cookie ?? '')[SESSION_COOKIE]);
    if (existing.success) {
      req.sessionId = existing.data;
    } else {
      req.sessionId = randomUUID();
      res.cookie(SESSION_COOKIE, req.sessionId, {
        httpOnly: true,
        sameSite: 'lax',
        secure: req.secure,
        path: '/',
        maxAge: SESSION_MAX_AGE_MS,
      });
    }
    next();
  }
}
