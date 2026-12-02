import { z } from 'zod';
import { dateTimeSchema, idSchema, uuidSchema } from './common.js';

export const HOLD_MAX_QTY = 6;

/** A hold lasts 10 minutes and can be extended once, by 5 minutes. */
export const HOLD_MINUTES = 10;
export const HOLD_EXTENSION_MINUTES = 5;

export const holdQtySchema = z.int().min(1).max(HOLD_MAX_QTY);

export const holdCreateRequestSchema = z.object({
  tierId: idSchema,
  qty: holdQtySchema,
  /** Required by the server only when the tier is a drop. */
  dropToken: z.string().max(512).optional(),
  /** Checked only when TURNSTILE_SECRET is set. */
  turnstileToken: z.string().max(2048).optional(),
  /**
   * Honeypot: hidden from people, so any value means a bot. Validation accepts it
   * on purpose, so the guard (not a 400) decides how to answer.
   */
  website: z.string().max(200).optional(),
});

/** 201 from POST /holds, 200 from POST /holds/:id/extend. Conflicts answer 409. */
export const holdSchema = z.object({
  holdId: uuidSchema,
  tierId: idSchema,
  qty: holdQtySchema,
  expiresAt: dateTimeSchema,
  extended: z.boolean(),
  /**
   * The database clock when the hold was answered, so the client counts down on server time. The
   * API always sends it; optional only so holds built before the field (fixtures) stay valid.
   */
  serverNow: dateTimeSchema.optional(),
});

export const holdParamsSchema = z.object({ id: uuidSchema });

export type HoldCreateRequest = z.infer<typeof holdCreateRequestSchema>;
export type Hold = z.infer<typeof holdSchema>;
export type HoldParams = z.infer<typeof holdParamsSchema>;
