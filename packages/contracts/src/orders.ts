import { z } from 'zod';
import { centsSchema, uuidSchema } from './common.js';
import { HOLD_MAX_QTY } from './holds.js';

export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';

/** A client-generated UUID is recommended. */
export const idempotencyKeySchema = z
  .string()
  .regex(/^[\w-]+$/)
  .min(8)
  .max(128);

/** Required request headers of POST /orders, by canonical name (Node reads them lowercased). */
export const orderHeadersSchema = z.object({
  [IDEMPOTENCY_KEY_HEADER]: idempotencyKeySchema,
});

export const paymentPlanSchema = z.enum(['full', 'instalments']);

export const paymentMethodSchema = z.enum(['apple_pay', 'google_pay', 'card']);

export const orderHolderSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

/** Payment is simulated. One holder per ticket in the hold. */
export const orderCreateRequestSchema = z.object({
  holdId: uuidSchema,
  holders: z.array(orderHolderSchema).min(1).max(HOLD_MAX_QTY),
  paymentPlan: paymentPlanSchema,
  paymentMethod: paymentMethodSchema,
  /**
   * Demo toggle for the "payment failed" state: the server answers 402 payment_failed and
   * changes nothing, so a retry with the same Idempotency-Key and no toggle goes through.
   */
  simulateFailure: z.boolean().optional(),
});

export const orderStatusSchema = z.enum(['paid']);

export const orderTicketSchema = z.object({
  id: uuidSchema,
  holderName: z.string(),
});

/**
 * 201 from POST /orders; a retry with the same Idempotency-Key answers the same body.
 * Failures use the error codes payment_failed, hold_expired, sold_out and already_used.
 */
export const orderResponseSchema = z.object({
  orderId: uuidSchema,
  status: orderStatusSchema,
  totalCents: centsSchema,
  tickets: z.array(orderTicketSchema),
});

export type PaymentPlan = z.infer<typeof paymentPlanSchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type OrderHolder = z.infer<typeof orderHolderSchema>;
export type OrderCreateRequest = z.infer<typeof orderCreateRequestSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type OrderTicket = z.infer<typeof orderTicketSchema>;
export type OrderResponse = z.infer<typeof orderResponseSchema>;
