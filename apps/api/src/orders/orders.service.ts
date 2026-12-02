import type { OrderCreateRequest, OrderResponse } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { isUniqueViolation } from '../database/pg-errors.js';
import { ApiException } from '../errors/api.exception.js';
import { isUsable, unusableHold } from '../holds/hold-state.js';
import { PassportEventsService } from '../passport-events/passport-events.service.js';
import { hashOrderRequest, type OrderRecord, toOrderResponse } from './order-request.js';
import { type NewOrder, OrdersRepository } from './orders.repository.js';
import { type PaymentAuthorization, PaymentSimulator } from './payment-simulator.js';

/**
 * Checkout from an active hold. An Idempotency-Key replays its order to the same session and
 * the same request; with a different request, or from another session, it is refused. The payment
 * is authorized first, then the hold is claimed, and only an order that exists is captured.
 */
@Injectable()
export class OrdersService {
  constructor(
    private readonly orders: OrdersRepository,
    private readonly payments: PaymentSimulator,
    private readonly passport: PassportEventsService,
  ) {}

  /** A placed (or replayed) order issues the tickets and earns the "boarding" stamp. */
  async create(
    sessionId: string,
    idempotencyKey: string,
    request: OrderCreateRequest,
  ): Promise<OrderResponse> {
    const order = await this.checkout(sessionId, idempotencyKey, request);
    await this.passport.recordAfterPurchaseStep(sessionId, 'boarding');
    return order;
  }

  private async checkout(
    sessionId: string,
    idempotencyKey: string,
    request: OrderCreateRequest,
  ): Promise<OrderResponse> {
    const requestHash = hashOrderRequest(request);
    const holderNames = request.holders.map((holder) => holder.name);
    const replayed = await this.replay(sessionId, idempotencyKey, requestHash, holderNames);
    if (replayed) return replayed;

    const hold = await this.orders.findCheckoutHold(request.holdId, sessionId);
    if (!hold || !isUsable(hold)) throw unusableHold(hold);
    if (hold.tooFast) {
      throw new ApiException('rate_limited', 'Checkout came too fast after the hold');
    }
    if (request.holders.length !== hold.qty) {
      const message = `This hold has ${hold.qty} tickets: give one holder name per ticket`;
      throw new ApiException('validation_failed', message, [{ path: 'holders', message }]);
    }
    // Before anything is written: a declined payment leaves the hold active, stores no order
    // and so leaves the Idempotency-Key free for the retry.
    const authorization = await this.payments.authorize(request);

    const order = { holdId: request.holdId, sessionId, idempotencyKey, requestHash, holderNames };
    const placed = await this.claim(order, authorization);
    if (placed) return toOrderResponse(placed, holderNames);
    // Lost a race: a concurrent retry with this key may have placed the order meanwhile.
    const raced = await this.replay(sessionId, idempotencyKey, requestHash, holderNames);
    if (raced) return raced;
    throw unusableHold(await this.orders.findCheckoutHold(request.holdId, sessionId));
  }

  /**
   * The hold may have expired, or gone to a concurrent order, during the payment wait: the money
   * is taken only once the order is written, and released whenever it is not.
   */
  private async claim(
    order: NewOrder,
    authorization: PaymentAuthorization,
  ): Promise<OrderRecord | undefined> {
    let placed: OrderRecord | undefined;
    try {
      placed = await this.orders.place(order);
    } catch (error) {
      this.payments.void(authorization);
      if (isUniqueViolation(error)) return undefined;
      throw error;
    }
    if (placed) this.payments.capture(authorization);
    else this.payments.void(authorization);
    return placed;
  }

  private async replay(
    sessionId: string,
    idempotencyKey: string,
    requestHash: string,
    holderNames: readonly string[],
  ): Promise<OrderResponse | undefined> {
    const stored = await this.orders.findByKey(idempotencyKey);
    if (!stored) return undefined;
    if (stored.sessionId !== sessionId || stored.requestHash !== requestHash) {
      throw new ApiException('already_used', 'This Idempotency-Key belongs to another request');
    }
    return toOrderResponse(stored, holderNames);
  }
}
