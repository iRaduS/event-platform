import { z } from 'zod';
import { dateSchema, idSchema, localeSchema } from './common.js';
import { profileSchema } from './profile.js';

/** One code per model feature (plus the weather rule), so the UI can pick an icon or translate. */
export const recoReasonCodeSchema = z.enum([
  'sound_match',
  'vibe_match',
  'group_fit',
  'budget_fit',
  'energy_match',
  'similar_to_liked',
  'popular',
  'weather',
]);

export const recoReasonSchema = z.object({
  code: recoReasonCodeSchema,
  label: z.string().min(1),
});

export const recoContextSchema = z.object({
  eventId: idSchema.optional(),
  date: dateSchema.optional(),
});

export const recoRequestSchema = profileSchema.extend({
  context: recoContextSchema,
  k: z.int().min(1).max(20),
  /** Language of the reason labels. */
  locale: localeSchema.default('ro'),
});

export const recoItemSchema = z.object({
  eventId: idSchema,
  score: z.number().min(0).max(1),
  reasons: z.array(recoReasonSchema),
});

/** `fallback`: ml did not answer in time and the API ranked by tags itself. */
export const recoSourceSchema = z.enum(['ml', 'fallback']);

export const recoResponseSchema = z.object({
  items: z.array(recoItemSchema),
  source: recoSourceSchema,
});

export type RecoReasonCode = z.infer<typeof recoReasonCodeSchema>;
export type RecoReason = z.infer<typeof recoReasonSchema>;
export type RecoContext = z.infer<typeof recoContextSchema>;
export type RecoRequest = z.infer<typeof recoRequestSchema>;
export type RecoItem = z.infer<typeof recoItemSchema>;
export type RecoSource = z.infer<typeof recoSourceSchema>;
export type RecoResponse = z.infer<typeof recoResponseSchema>;
