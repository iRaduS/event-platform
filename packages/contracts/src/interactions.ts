import { z } from 'zod';
import { idSchema } from './common.js';

export const interactionKindSchema = z.enum(['like', 'skip', 'click', 'save']);

/** POST /interactions answers 204. `itemId` is an event id or a post id from the vibe swipe. */
export const interactionRequestSchema = z.object({
  itemId: idSchema,
  kind: interactionKindSchema,
});

export type InteractionKind = z.infer<typeof interactionKindSchema>;
export type InteractionRequest = z.infer<typeof interactionRequestSchema>;
