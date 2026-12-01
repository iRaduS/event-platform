import { setTimeout } from 'node:timers/promises';
import type { OrderCreateRequest } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { ApiException } from '../errors/api.exception.js';

const PAYMENT_MS = 1_500;

/** For the demo, like `simulateFailure`: a holder named FAIL makes the payment fail. */
const DECLINED_HOLDER = 'FAIL';

/** Simulated payment ("plată simulată"): no provider, no card data, only the wait. */
@Injectable()
export class PaymentSimulator {
  async charge({ holders, simulateFailure }: OrderCreateRequest): Promise<void> {
    await setTimeout(PAYMENT_MS);
    const declined = holders.some((holder) => holder.name.toUpperCase() === DECLINED_HOLDER);
    if (simulateFailure === true || declined) {
      throw new ApiException('payment_failed', 'The simulated payment was declined');
    }
  }
}
