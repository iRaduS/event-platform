import { z } from 'zod';
import { generationModeSchema, idSchema, localeSchema } from './common.js';
import { eventSchema } from './catalog.js';
import { hexColorSchema, themeSchema } from './theme.js';

export const organizerSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  theme: themeSchema,
});

/** Sent by Organizer Studio when the deployment sets ORGANIZER_KEY; refused with `unauthorized`. */
export const ORGANIZER_KEY_HEADER = 'X-Organizer-Key';

/** Request headers of POST /organizer/events: the key, only where the deployment sets one. */
export const organizerHeadersSchema = z.object({
  [ORGANIZER_KEY_HEADER]: z.string().min(1).optional(),
});

/**
 * Control characters and bidirectional overrides: nobody types them into a form, and in a name or a
 * brief that later reaches Nova's prompt they can only disguise text. The brief keeps line breaks.
 * The name goes into that prompt verbatim, inside tags, so it may not hold `<` or `>` either.
 */
const SINGLE_LINE = /^[^\p{Cc}\u202A-\u202E\u2066-\u2069<>]*$/u;
const MULTI_LINE = /^(?:[\t\n\r]|[^\p{Cc}\u202A-\u202E\u2066-\u2069])*$/u;

export const organizerEventCreateRequestSchema = z.object({
  brief: z.string().trim().min(10).max(1000).regex(MULTI_LINE),
  accent: hexColorSchema,
  name: z.string().trim().min(2).max(60).regex(SINGLE_LINE),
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
