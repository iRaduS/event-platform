import { z } from 'zod';
import { centsSchema, dateTimeSchema, idSchema } from './common.js';
import { themeSchema } from './theme.js';

export const eventKindSchema = z.enum(['festival', 'experience']);

export const eventEnergySchema = z.int().min(1).max(5);

export const tierSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  /** Ticket price before fees. */
  priceCents: centsSchema,
  feeCents: centsSchema,
  /** priceCents + feeCents: the only price the UI shows. */
  totalCents: centsSchema,
  capacity: z.int().nonnegative(),
  available: z.int().nonnegative(),
  priceRisesAt: dateTimeSchema.nullable(),
  /** Ticket price before fees from priceRisesAt on, on the same basis as priceCents. */
  nextPriceCents: centsSchema.nullable(),
  demo: z.boolean(),
  /**
   * A drop tier: POST /holds needs a fresh token from POST /drops/:tierId/token. The API always
   * sends it; optional only so tiers built before the field (fixtures) stay valid.
   */
  drop: z.boolean().optional(),
});

export const eventSchema = z.object({
  id: idSchema,
  organizerId: idSchema,
  brand: idSchema,
  kind: eventKindSchema,
  name: z.string().min(1),
  /** Zone id from the venue in the seed, e.g. `arena` or `promenada`. */
  zone: idSchema,
  startsAt: dateTimeSchema,
  endsAt: dateTimeSchema,
  tags: z.array(z.string()),
  minAge: z.int().nonnegative().nullable(),
  description: z.string(),
  /** Announced artists from the seed only; never invented. */
  artists: z.array(z.string()),
  demo: z.boolean(),
  energy: eventEnergySchema,
  /** Resolved: event theme, else organizer theme, else `platform`. */
  theme: themeSchema,
  tiers: z.array(tierSchema),
});

export const eventListResponseSchema = z.object({
  items: z.array(eventSchema),
});

export const eventParamsSchema = z.object({ id: idSchema });

export type EventKind = z.infer<typeof eventKindSchema>;
export type Tier = z.infer<typeof tierSchema>;
export type CatalogEvent = z.infer<typeof eventSchema>;
export type EventListResponse = z.infer<typeof eventListResponseSchema>;
export type EventParams = z.infer<typeof eventParamsSchema>;
