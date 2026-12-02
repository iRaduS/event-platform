import { randomUUID } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import type { OrderCreateRequest } from '@eps/contracts';
import { Injectable, Logger } from '@nestjs/common';
import { ApiException } from '../errors/api.exception.js';

const PAYMENT_MS = 1_500;

/** Money reserved on the buyer's card, not yet taken: captured or voided once. */
export interface PaymentAuthorization {
  id: string;
}

/**
 * Simulated payment ("plată simulată"): no provider, no card data. Authorize carries the wait and
 * the decline; capture and void are instant, as they would be against a real PSP's API.
 */
@Injectable()
export class PaymentSimulator {
  private readonly logger = new Logger(PaymentSimulator.name);

  async authorize({ simulateFailure }: OrderCreateRequest): Promise<PaymentAuthorization> {
    await setTimeout(PAYMENT_MS);
    if (simulateFailure === true) {
      throw new ApiException('payment_failed', 'The simulated payment was declined');
    }
    return { id: randomUUID() };
  }

  capture({ id }: PaymentAuthorization): void {
    this.logger.log(`Simulated payment ${id} captured`);
  }

  void({ id }: PaymentAuthorization): void {
    this.logger.log(`Simulated payment ${id} voided: the hold could not be claimed`);
  }
}
