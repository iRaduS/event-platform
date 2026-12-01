import {
  type BuiltinThemeId,
  guideAvatarSchema,
  type Theme,
  themeColorsSchema,
  themeRadiusSchema,
  themeSchema,
} from '@eps/contracts';
import { z } from 'zod';
import { readDataFile } from '../data-files/read-data-file.js';

/** Clasp names for themes whose seed entry has no `name`. */
const BRAND_NAMES: Record<BuiltinThemeId, string> = {
  nibiru: 'NIBIRU',
  'beach-please': 'Beach, Please!',
  platform: 'EPS Next',
};

/** One entry of seed_facts.json → themes, in the seed's own snake_case. */
const seedThemeSchema = z.object({
  name: z.string().min(1).optional(),
  color: themeColorsSchema,
  levels: themeSchema.shape.levels,
  font: z.object({
    display: z.string().min(1),
    body: z.string().min(1),
    display_weight: z.int(),
    upper: z.boolean(),
    tracking: z.string(),
  }),
  radius: themeRadiusSchema,
  guide: z.object({ avatar: guideAvatarSchema }),
  voice: z.string(),
});

const seedFactsThemesSchema = z.object({
  themes: z.object({
    nibiru: seedThemeSchema,
    'beach-please': seedThemeSchema,
    platform: seedThemeSchema,
  }),
});

type SeedTheme = z.infer<typeof seedThemeSchema>;

export type BuiltinThemes = Record<BuiltinThemeId, Theme>;

function toTheme(id: BuiltinThemeId, { name, font, ...tokens }: SeedTheme): Theme {
  return themeSchema.parse({
    id,
    name: name ?? BRAND_NAMES[id],
    ...tokens,
    font: {
      display: font.display,
      body: font.body,
      displayWeight: font.display_weight,
      upper: font.upper,
      tracking: font.tracking,
    },
  });
}

/** The built-in themes, read from the seed every time: the seed is their only source. */
export async function loadBuiltinThemes(dataDir: string): Promise<BuiltinThemes> {
  const { themes } = await readDataFile(dataDir, 'seed_facts.json', seedFactsThemesSchema);
  return {
    nibiru: toTheme('nibiru', themes.nibiru),
    'beach-please': toTheme('beach-please', themes['beach-please']),
    platform: toTheme('platform', themes.platform),
  };
}
