import type { DropResponses } from '@eps/contracts';
import { HttpStatus, Injectable } from '@nestjs/common';
import { SharedStore } from '../shared-state/shared-store.js';

const COUNTED: Partial<Record<number, keyof DropResponses>> = {
  [HttpStatus.CREATED]: 'created',
  [HttpStatus.CONFLICT]: 'soldOut',
  [HttpStatus.TOO_MANY_REQUESTS]: 'rateLimited',
  [HttpStatus.FORBIDDEN]: 'blocked',
};

const keyOf = (answer: keyof DropResponses) => `drops:responses:${answer}`;

/**
 * POST /holds answers for the Drop Lab, on the shared store: with Redis, every instance's
 * answers since Redis started; without, this process's since it started. A count lost while
 * Redis errs costs the Drop Lab a number, never the answer being counted.
 */
@Injectable()
export class HoldResponseCounter {
  constructor(private readonly store: SharedStore) {}

  record(status: number): void {
    const answer = COUNTED[status];
    if (answer !== undefined) void this.store.increment(keyOf(answer)).catch(() => undefined);
  }

  async snapshot(): Promise<DropResponses> {
    const count = async (answer: keyof DropResponses) =>
      Number((await this.store.get(keyOf(answer)).catch(() => null)) ?? 0);
    const [created, soldOut, rateLimited, blocked] = await Promise.all([
      count('created'),
      count('soldOut'),
      count('rateLimited'),
      count('blocked'),
    ]);
    return { created, soldOut, rateLimited, blocked };
  }
}
