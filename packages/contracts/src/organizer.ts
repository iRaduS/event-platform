import { z } from 'zod';
import { generationModeSchema, idSchema, localeSchema } from './common.js';
import { eventSchema } from './catalog.js';
import { hexColorSchema, themeSchema } from './theme.js';

export const organizerSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  theme: themeSchema,
});

export const organizerEventCreateRequestSchema = z.object({
  brief: z.string().trim().min(10).max(1000),
  accent: hexColorSchema,
  name: z.string().trim().min(2).max(60),
  /** Language of the generated copy (description, tier names, rationales); `ro` when absent. */
  locale: localeSchema.optional(),
});

export const tierRationaleSchema = z.object({
  tierId: idSchema,
  rationale: z.string().min(1),
});

/** 201 from POST /organizer/events. `mode: 'demo'` means the template generator wrote it. */
export const organizerEventCreateResponseSchema = z.object({
  organizer: organizerSchema,
  event: eventSchema,
  tierRationales: z.array(tierRationaleSchema),
  mode: generationModeSchema,
});

export type Organizer = z.infer<typeof organizerSchema>;
export type OrganizerEventCreateRequest = z.infer<typeof organizerEventCreateRequestSchema>;
export type TierRationale = z.infer<typeof tierRationaleSchema>;
export type OrganizerEventCreateResponse = z.infer<typeof organizerEventCreateResponseSchema>;
