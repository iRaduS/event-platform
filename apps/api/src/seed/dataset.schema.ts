import {
  centsSchema,
  dateTimeSchema,
  eventEnergySchema,
  eventKindSchema,
  groupAnswerSchema,
  idSchema,
} from '@eps/contracts';
import { z } from 'zod';

/** The files in data/generated/, in the pipeline's snake_case (see DATASET_CARD.md). */
export const datasetEventSchema = z.object({
  id: idSchema,
  organizer_id: idSchema,
  brand: idSchema,
  kind: eventKindSchema,
  name: z.string().min(1),
  zone: idSchema,
  start: dateTimeSchema,
  end: dateTimeSchema,
  tags: z.array(z.string()),
  min_age: z.int().nonnegative().nullable(),
  description: z.string(),
  demo: z.boolean(),
  energy: eventEnergySchema,
  group_fit: z.record(groupAnswerSchema, z.number().min(0).max(1)),
  daytime: z.string().min(1),
  announced_artists: z.array(z.string()),
});

export const datasetTierSchema = z.object({
  id: idSchema,
  event_id: idSchema,
  name: z.string().min(1),
  price_cents: centsSchema,
  fee_cents: centsSchema,
  capacity: z.int().nonnegative(),
  price_rises_at: dateTimeSchema.nullable(),
  next_price_cents: centsSchema.nullable(),
  demo: z.boolean(),
});

export const datasetPostSchema = z.object({
  id: idSchema,
  event_id: idSchema,
  kind: z.string().min(1),
  caption: z.string(),
  tags: z.array(z.string()),
  synthetic: z.boolean(),
});

export type DatasetEvent = z.infer<typeof datasetEventSchema>;
export type DatasetTier = z.infer<typeof datasetTierSchema>;
export type DatasetPost = z.infer<typeof datasetPostSchema>;
