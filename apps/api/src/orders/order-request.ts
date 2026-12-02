import { createHash, randomBytes } from 'node:crypto';
import type { OrderCreateRequest, OrderResponse, OrderTicket } from '@eps/contracts';

/** Filling in holder names takes a person longer than this; a script does not. */
export const MIN_CHECKOUT_SECONDS = 3;

/**
 * What makes two order requests "the same" for an Idempotency-Key retry: the order itself, not
 * the `simulateFailure` demo switch.
 */
export function hashOrderRequest(request: OrderCreateRequest): string {
  const canonical = JSON.stringify([
    request.holdId,
    request.holders.map((holder) => holder.name),
    request.paymentPlan,
    request.paymentMethod,
  ]);
  return createHash('sha256').update(canonical).digest('hex');
}

/** 192 random bits: the QR code is the ticket, so it must not be guessable. */
export function newQrToken(): string {
  return randomBytes(24).toString('base64url');
}

export interface OrderRecord {
  id: string;
  status: OrderResponse['status'];
  totalCents: number;
  tickets: OrderTicket[];
}

/**
 * Tickets in the order the holders were typed ("Bilet 1" is the first name), with ids breaking ties
 * between equal names. A replay carries the same holders (the request hash says so), so it answers
 * byte for byte the same body.
 */
export function toOrderResponse(order: OrderRecord, holderNames: readonly string[]): OrderResponse {
  const rank = (ticket: OrderTicket) => holderNames.indexOf(ticket.holderName);
  return {
    orderId: order.id,
    status: order.status,
    totalCents: order.totalCents,
    tickets: order.tickets.toSorted((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id)),
  };
}
