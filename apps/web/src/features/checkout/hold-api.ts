import {
  apiRoutes,
  type Hold,
  IDEMPOTENCY_KEY_HEADER,
  type OrderCreateRequest,
  type OrderResponse,
} from '@eps/contracts';
import { deleteNoContent, pathWith, postJson, sendJson } from '@/shared/api/client';

export function createHold(tierId: string, qty: number): Promise<Hold> {
  const { path, response } = apiRoutes.createHold;
  return postJson(path, { tierId, qty }, response);
}

export function extendHold(holdId: string): Promise<Hold> {
  const { path, response } = apiRoutes.extendHold;
  return postJson(pathWith(path, { id: holdId }), undefined, response);
}

export function releaseHold(holdId: string): Promise<void> {
  return deleteNoContent(pathWith(apiRoutes.releaseHold.path, { id: holdId }));
}

/** The key stays the same for every retry of one attempt, so the API charges at most once. */
export function createOrder(body: OrderCreateRequest, idempotencyKey: string) {
  const { path, response } = apiRoutes.createOrder;
  return sendJson<OrderResponse>(
    path,
    { method: 'POST', body, headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey } },
    response,
  );
}
