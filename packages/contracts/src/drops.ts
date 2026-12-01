import { z } from 'zod';
import { dateTimeSchema, idSchema } from './common.js';

const countSchema = z.int().nonnegative();

/** A drop token admits one session to POST /holds on one drop tier for this long. */
export const DROP_TOKEN_TTL_SECONDS = 120;

export const dropTokenParamsSchema = z.object({ tierId: idSchema });

/** 200 from POST /drops/:tierId/token; send `token` as `dropToken` in POST /holds. */
export const dropTokenResponseSchema = z.object({
  token: z.string().min(1),
  expiresAt: dateTimeSchema,
});

/** Counts read from the database; oversold must stay 0. */
export const dropTierStatsSchema = z.object({
  tierId: idSchema,
  eventId: idSchema,
  name: z.string(),
  capacity: countSchema,
  available: countSchema,
  /** Tickets in active holds. */
  heldTickets: countSchema,
  /** Tickets in paid orders. */
  soldTickets: countSchema,
  oversold: countSchema,
});

/** Hold responses counted by the API since it started. */
export const dropResponsesSchema = z.object({
  created: countSchema,
  soldOut: countSchema,
  rateLimited: countSchema,
  blocked: countSchema,
});

export const dropStatsResponseSchema = z.object({
  tiers: z.array(dropTierStatsSchema),
  responses: dropResponsesSchema,
  updatedAt: dateTimeSchema,
});

export type DropTokenParams = z.infer<typeof dropTokenParamsSchema>;
export type DropTokenResponse = z.infer<typeof dropTokenResponseSchema>;
export type DropTierStats = z.infer<typeof dropTierStatsSchema>;
export type DropResponses = z.infer<typeof dropResponsesSchema>;
export type DropStatsResponse = z.infer<typeof dropStatsResponseSchema>;
