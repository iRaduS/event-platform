import type { OrderCreateRequest, OrderResponse, Ticket } from '@eps/contracts';
import { recordStamp } from '../session';
import { activeHold, findTier, markOrdered } from './inventory';

/** S6: a holder named "FAIL" makes the simulated payment fail, like the demo switch. */
const FAIL_NAME = 'FAIL';

/** The API's bot guard: an order sooner than this after its hold answers rate_limited. */
const MIN_CHECKOUT_MS = 3000;

const byIdempotencyKey = new Map<string, OrderResponse>();
const tickets = new Map<string, Ticket>();

function qrToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export type OrderResult =
  | { order: OrderResponse; replay: boolean }
  | {
      error:
        | 'not_found'
        | 'hold_expired'
        | 'already_used'
        | 'payment_failed'
        | 'validation_failed'
        | 'rate_limited';
    };

/** POST /orders: a retry with the same key answers the same body; payment is simulated. */
export function placeOrder(key: string, request: OrderCreateRequest): OrderResult {
  const replay = byIdempotencyKey.get(key);
  if (replay) return { order: replay, replay: true };

  const held = activeHold(request.holdId);
  if ('error' in held) return held;
  const { hold } = held;
  if (Date.now() - held.createdAt < MIN_CHECKOUT_MS) return { error: 'rate_limited' };
  if (request.holders.length !== hold.qty) return { error: 'validation_failed' };
  const found = findTier(hold.tierId);
  if (!found) return { error: 'not_found' };
  const failed =
    request.simulateFailure === true ||
    request.holders.some((h) => h.name.trim().toUpperCase() === FAIL_NAME);
  if (failed) return { error: 'payment_failed' };

  const { event, tier } = found;
  const orderId = crypto.randomUUID();
  const issued = request.holders.map((holder) => {
    const ticket: Ticket = {
      id: crypto.randomUUID(),
      orderId,
      holderName: holder.name.trim(),
      tierName: tier.name,
      qrToken: qrToken(),
      event: {
        id: event.id,
        name: event.name,
        brand: event.brand,
        kind: event.kind,
        zone: event.zone,
        startsAt: event.startsAt,
        endsAt: event.endsAt,
      },
      theme: event.theme,
    };
    tickets.set(ticket.id, ticket);
    return { id: ticket.id, holderName: ticket.holderName };
  });

  markOrdered(hold.holdId);
  recordStamp('boarding');
  const order: OrderResponse = {
    orderId,
    status: 'paid',
    totalCents: tier.totalCents * hold.qty,
    tickets: issued,
  };
  byIdempotencyKey.set(key, order);
  return { order, replay: false };
}

export function findTicket(id: string): Ticket | undefined {
  return tickets.get(id);
}
