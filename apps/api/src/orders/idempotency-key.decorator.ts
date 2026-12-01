import { IDEMPOTENCY_KEY_HEADER, orderHeadersSchema } from '@eps/contracts';
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { ApiException } from '../errors/api.exception.js';

/** The required `Idempotency-Key` header, validated against the contract. */
export const IdempotencyKey = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest<Request>();
  const parsed = orderHeadersSchema.safeParse({
    [IDEMPOTENCY_KEY_HEADER]: request.header(IDEMPOTENCY_KEY_HEADER),
  });
  if (!parsed.success) {
    const message = `${IDEMPOTENCY_KEY_HEADER} header is required: 8 to 128 letters, digits, - or _`;
    throw new ApiException('validation_failed', message, [
      { path: IDEMPOTENCY_KEY_HEADER, message },
    ]);
  }
  return parsed.data[IDEMPOTENCY_KEY_HEADER];
});
