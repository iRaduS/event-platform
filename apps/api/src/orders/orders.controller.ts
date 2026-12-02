import {
  type OrderCreateRequest,
  orderCreateRequestSchema,
  type OrderResponse,
} from '@eps/contracts';
import { Body, Controller, Post } from '@nestjs/common';
import { StrictRateLimit } from '../rate-limit/rate-limit.module.js';
import { SessionId } from '../session/session-id.decorator.js';
import { IdempotencyKey } from './idempotency-key.decorator.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
@StrictRateLimit()
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(
    @SessionId() sessionId: string,
    @IdempotencyKey() idempotencyKey: string,
    @Body({ schema: orderCreateRequestSchema }) request: OrderCreateRequest,
  ): Promise<OrderResponse> {
    return this.orders.create(sessionId, idempotencyKey, request);
  }
}
