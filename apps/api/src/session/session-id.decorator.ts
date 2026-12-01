import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/** The caller's session id, e.g. `create(@SessionId() sessionId: string)`. */
export const SessionId = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const { sessionId } = ctx.switchToHttp().getRequest<Request>();
  if (!sessionId) {
    throw new Error('SessionMiddleware does not cover this route');
  }
  return sessionId;
});
