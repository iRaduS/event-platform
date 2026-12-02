import {
  apiRoutes,
  holdCreateRequestSchema,
  IDEMPOTENCY_KEY_HEADER,
  idempotencyKeySchema,
  orderCreateRequestSchema,
} from '@eps/contracts';
import { HttpResponse, http } from 'msw';
import { countHoldResponse, dropStats } from '../commerce/drop-stats';
import { issueDropToken, verifyDropToken } from '../commerce/drop-tokens';
import { createHold, extendHold, findTier, releaseHold } from '../commerce/inventory';
import { findTicket, placeOrder } from '../commerce/orders';
import { recordStamp } from '../session';
import { apiError, delay, parseBody } from './http';

/** S6: the simulated payment takes 1.5 s. */
const PAYMENT_MS = 1500;

const id = (params: Record<string, unknown>) => String(params.id);

export const commerceHandlers = [
  http.post(apiRoutes.issueDropToken.path, ({ params }) => {
    const tierId = String(params.tierId);
    if (!findTier(tierId)) return apiError('not_found', 'Tier not found');
    return HttpResponse.json(issueDropToken(tierId));
  }),
  http.post(apiRoutes.createHold.path, async ({ request }) => {
    const body = await parseBody(request, holdCreateRequestSchema);
    if (body.error) return body.error;
    const { tierId, dropToken } = body.data;
    if (findTier(tierId)?.tier.drop && !verifyDropToken(dropToken, tierId)) {
      countHoldResponse('blocked');
      return apiError('forbidden', 'This request was blocked');
    }
    const result = createHold(body.data.tierId, body.data.qty);
    if ('error' in result) {
      if (result.error === 'sold_out') countHoldResponse('soldOut');
      return apiError(result.error, `Hold refused: ${result.error}`);
    }
    countHoldResponse('created');
    if (result.hold.qty >= 2) recordStamp('crew');
    return HttpResponse.json(result.hold, { status: 201 });
  }),
  http.get(apiRoutes.getDropStats.path, () => HttpResponse.json(dropStats())),
  http.post(apiRoutes.extendHold.path, ({ params }) => {
    const result = extendHold(id(params));
    if ('error' in result) return apiError(result.error, `Extension refused: ${result.error}`);
    return HttpResponse.json(result.hold);
  }),
  http.delete(apiRoutes.releaseHold.path, ({ params }) => {
    if (!releaseHold(id(params))) return apiError('not_found', 'Hold not found');
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(apiRoutes.createOrder.path, async ({ request }) => {
    const key = idempotencyKeySchema.safeParse(request.headers.get(IDEMPOTENCY_KEY_HEADER));
    if (!key.success) return apiError('validation_failed', 'Idempotency-Key header is required');
    const body = await parseBody(request, orderCreateRequestSchema);
    if (body.error) return body.error;
    const result = placeOrder(key.data, body.data);
    if ('error' in result) {
      if (result.error === 'payment_failed') await delay(PAYMENT_MS);
      return apiError(result.error, `Order refused: ${result.error}`);
    }
    if (!result.replay) await delay(PAYMENT_MS);
    return HttpResponse.json(result.order, { status: 201 });
  }),
  http.get(apiRoutes.getTicket.path, ({ params }) => {
    const ticket = findTicket(id(params));
    return ticket ? HttpResponse.json(ticket) : apiError('not_found', 'Ticket not found');
  }),
];
