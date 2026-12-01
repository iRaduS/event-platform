import { BUILTIN_THEME_IDS, type BuiltinThemeId, type Theme, themeSchema } from '@eps/contracts';
import { themes as seedThemes, venue } from '@data/seed_facts.json';

/**
 * The seed carries no display name per theme; the clasp needs one. Names are text,
 * never logos (CLAUDE.md).
 */
const BRAND_NAMES: Record<BuiltinThemeId, string> = {
  nibiru: venue.name,
  'beach-please': 'Beach, Please!',
  platform: 'EPS',
};

type SeedTheme = (typeof seedThemes)[BuiltinThemeId];

function fromSeed(id: BuiltinThemeId, seed: SeedTheme): Theme {
  return themeSchema.parse({
    id,
    name: BRAND_NAMES[id],
    color: seed.color,
    levels: seed.levels,
    font: {
      display: seed.font.display,
      body: seed.font.body,
      displayWeight: seed.font.display_weight,
      upper: seed.font.upper,
      tracking: seed.font.tracking,
    },
    radius: seed.radius,
    guide: seed.guide,
    voice: seed.voice,
  });
}

export const BUILTIN_THEMES: Record<BuiltinThemeId, Theme> = {
  nibiru: fromSeed('nibiru', seedThemes.nibiru),
  'beach-please': fromSeed('beach-please', seedThemes['beach-please']),
  platform: fromSeed('platform', seedThemes.platform),
};

export function isBuiltinThemeId(id: string): id is BuiltinThemeId {
  return (BUILTIN_THEME_IDS as readonly string[]).includes(id);
}

/** The resort that hosts every event (seed `venue`) dresses the discovery screens, as in the design. */
export const DISCOVERY_THEME_ID: BuiltinThemeId = isBuiltinThemeId(venue.id)
  ? venue.id
  : 'platform';
