import { z } from 'zod';
import { dateTimeSchema, idSchema } from './common.js';

const countSchema = z.int().nonnegative();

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

export type DropTierStats = z.infer<typeof dropTierStatsSchema>;
export type DropResponses = z.infer<typeof dropResponsesSchema>;
export type DropStatsResponse = z.infer<typeof dropStatsResponseSchema>;
