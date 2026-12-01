import { setTimeout } from 'node:timers/promises';
import type { OrderCreateRequest } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { ApiException } from '../errors/api.exception.js';

const PAYMENT_MS = 1_500;

/** Simulated payment ("plată simulată"): no provider, no card data, only the wait. */
@Injectable()
export class PaymentSimulator {
  async charge({ simulateFailure }: OrderCreateRequest): Promise<void> {
    await setTimeout(PAYMENT_MS);
    if (simulateFailure === true) {
      throw new ApiException('payment_failed', 'The simulated payment was declined');
    }
  }
}
