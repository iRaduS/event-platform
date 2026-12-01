import { z } from 'zod';
import { idSchema } from './common.js';

export const BUILTIN_THEME_IDS = ['nibiru', 'beach-please', 'platform'] as const;

/** A built-in theme id or one created in Organizer Studio. */
export const themeIdSchema = idSchema;

/** Any CSS color the theme tokens accept: hex or rgba(). */
export const cssColorSchema = z.string().min(1).max(64);

export const hexColorSchema = z.string().regex(/^#[0-9a-f]{6}$/i);

export const themeColorsSchema = z.object({
  bg: cssColorSchema,
  surface: cssColorSchema,
  surface2: cssColorSchema,
  accent: cssColorSchema,
  onAccent: cssColorSchema,
  text: cssColorSchema,
  muted: cssColorSchema,
  line: cssColorSchema,
  alert: cssColorSchema,
  secondary: z.array(cssColorSchema),
});

export const themeFontSchema = z.object({
  display: z.string().min(1),
  body: z.string().min(1),
  displayWeight: z.int().min(100).max(900),
  upper: z.boolean(),
  tracking: z.string(),
});

export const themeRadiusSchema = z.object({
  card: z.int().nonnegative(),
  inner: z.int().nonnegative(),
  pill: z.boolean(),
});

export const guideAvatarSchema = z.enum(['astronaut', 'orb']);

/** Token structure of `data/seed_facts.json` → `themes`, in camelCase. */
export const themeSchema = z.object({
  id: themeIdSchema,
  /** Brand name shown on the Brățara clasp. */
  name: z.string().min(1),
  color: themeColorsSchema,
  /** Passport level colors, levels 1 to 4. */
  levels: z.tuple([cssColorSchema, cssColorSchema, cssColorSchema, cssColorSchema]),
  font: themeFontSchema,
  radius: themeRadiusSchema,
  guide: z.object({ avatar: guideAvatarSchema }),
  /** Tone of voice for Nova and generated copy. */
  voice: z.string(),
});

export type BuiltinThemeId = (typeof BUILTIN_THEME_IDS)[number];
export type ThemeColors = z.infer<typeof themeColorsSchema>;
export type ThemeFont = z.infer<typeof themeFontSchema>;
export type GuideAvatar = z.infer<typeof guideAvatarSchema>;
export type Theme = z.infer<typeof themeSchema>;
