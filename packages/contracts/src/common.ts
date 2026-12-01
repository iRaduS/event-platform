import { z } from 'zod';

/** Catalog ids (events, tiers, organizers, themes): URL-safe slugs such as `galaxia-2027`. */
export const idSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9_-]*$/i)
  .max(100);

/** Ids the server generates for holds, orders and tickets. */
export const uuidSchema = z.uuid();

/** Money is always integer EUR cents in the API; the web converts to RON only for display. */
export const centsSchema = z.int().nonnegative();

export const dateTimeSchema = z.iso.datetime({ offset: true });

export const dateSchema = z.iso.date();

export const localeSchema = z.enum(['ro', 'en']);

/** Where an answer came from: a configured provider, or the scripted/template fallback. */
export const generationModeSchema = z.enum(['live', 'demo']);

export type Locale = z.infer<typeof localeSchema>;
export type GenerationMode = z.infer<typeof generationModeSchema>;
