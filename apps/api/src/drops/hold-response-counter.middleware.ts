import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { HoldResponseCounter } from './hold-response-counter.js';

/** Counts on `finish`, so answers from the throttler and the bot checks are counted too. */
@Injectable()
export class HoldResponseCounterMiddleware implements NestMiddleware<Request, Response> {
  constructor(private readonly counter: HoldResponseCounter) {}

  use(_req: Request, res: Response, next: NextFunction): void {
    res.on('finish', () => {
      this.counter.record(res.statusCode);
    });
    next();
  }
}
