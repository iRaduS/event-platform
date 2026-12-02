import { hexColorSchema, readableOn, type Theme, themeFromAccent } from '@eps/contracts';
import { BUILTIN_THEMES } from '@/features/theme/builtin-themes';

/** The theme id the live preview registers; never a builtin or an organizer id. */
export const STUDIO_PREVIEW_THEME_ID = 'studio-preview';

export const DEFAULT_STUDIO_ACCENT = '#B9A6FF';

/** Starting points only; any colour from the picker works. Not brand colours. */
export const STUDIO_SWATCHES = [
  DEFAULT_STUDIO_ACCENT,
  '#ADE2FF',
  '#F4C85D',
  '#FF6A60',
  '#00C2A8',
  '#3D5AFE',
] as const;

const platform = BUILTIN_THEMES.platform;

/** Accepts only #rrggbb, so nothing else from the picker or the URL reaches the CSSOM. */
export function isHexColor(value: string): boolean {
  return hexColorSchema.safeParse(value).success;
}

export interface StudioContrast {
  onAccent: string;
  ratio: number;
}

export function studioContrast(accent: string): StudioContrast {
  const { color, ratio } = readableOn(accent);
  return { onAccent: color, ratio };
}

/** The live preview: the same theme the API saves for the organizer, under the preview id. */
export function buildStudioTheme(accent: string, name: string): Theme {
  return themeFromAccent({
    id: STUDIO_PREVIEW_THEME_ID,
    name: name.trim() || platform.name,
    accent: isHexColor(accent) ? accent : DEFAULT_STUDIO_ACCENT,
    voice: platform.voice,
    platform,
  });
}
