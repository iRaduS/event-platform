import type { DropResponses } from '@eps/contracts';
import { HttpStatus, Injectable } from '@nestjs/common';

const COUNTED: Partial<Record<number, keyof DropResponses>> = {
  [HttpStatus.CREATED]: 'created',
  [HttpStatus.CONFLICT]: 'soldOut',
  [HttpStatus.TOO_MANY_REQUESTS]: 'rateLimited',
  [HttpStatus.FORBIDDEN]: 'blocked',
};

/** POST /holds answers since this process started, for the Drop Lab. Per instance. */
@Injectable()
export class HoldResponseCounter {
  private readonly counts: DropResponses = { created: 0, soldOut: 0, rateLimited: 0, blocked: 0 };

  record(status: number): void {
    const key = COUNTED[status];
    if (key !== undefined) this.counts[key] += 1;
  }

  snapshot(): DropResponses {
    return { ...this.counts };
  }
}
