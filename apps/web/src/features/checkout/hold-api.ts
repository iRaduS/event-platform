import {
  apiRoutes,
  type Hold,
  IDEMPOTENCY_KEY_HEADER,
  type OrderCreateRequest,
  type OrderResponse,
} from '@eps/contracts';
import { deleteNoContent, pathWith, postJson, sendJson } from '@/shared/api/client';

function issueDropToken(tierId: string) {
  const { path, response } = apiRoutes.issueDropToken;
  return postJson(pathWith(path, { tierId }), undefined, response);
}

/** A drop tier admits a hold only with a fresh token from POST /drops/:tierId/token. */
export async function createHold(tierId: string, qty: number, drop: boolean): Promise<Hold> {
  const { path, response } = apiRoutes.createHold;
  const dropToken = drop ? (await issueDropToken(tierId)).token : undefined;
  return postJson(path, { tierId, qty, dropToken }, response);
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
