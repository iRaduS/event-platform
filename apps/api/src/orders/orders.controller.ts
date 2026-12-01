import {
  type OrderCreateRequest,
  orderCreateRequestSchema,
  type OrderResponse,
} from '@eps/contracts';
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { SessionId } from '../session/session-id.decorator.js';
import { IdempotencyKey } from './idempotency-key.decorator.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
@UseGuards(ThrottlerGuard)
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
