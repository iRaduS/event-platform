import { setTimeout } from 'node:timers/promises';
import type { OrderHolder } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { ApiException } from '../errors/api.exception.js';

const PAYMENT_MS = 1_500;

/** For the demo: a holder named FAIL makes the payment fail. */
const DECLINED_HOLDER = 'FAIL';

/** Simulated payment ("plată simulată"): no provider, no card data, only the wait. */
@Injectable()
export class PaymentSimulator {
  async charge(holders: readonly OrderHolder[]): Promise<void> {
    await setTimeout(PAYMENT_MS);
    if (holders.some((holder) => holder.name.toUpperCase() === DECLINED_HOLDER)) {
      throw new ApiException('payment_failed', 'The simulated payment was declined');
    }
  }
}
