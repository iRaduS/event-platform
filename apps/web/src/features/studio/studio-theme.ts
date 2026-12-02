import { hexColorSchema, type Theme, type ThemeColors, themeSchema } from '@eps/contracts';
import { BUILTIN_THEMES } from '@/features/theme/builtin-themes';
import { hexChannels, readableOn } from '@/features/theme/contrast';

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

type Base = Omit<ThemeColors, 'accent' | 'onAccent' | 'secondary'>;

const platform = BUILTIN_THEMES.platform;

/** A light accent sits on a dark base and a dark accent on the light platform base. */
const DARK_BASE: Base = {
  bg: '#000000',
  surface: '#121212',
  surface2: '#0A0A0A',
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.66)',
  line: 'rgba(255,255,255,0.12)',
  alert: '#F4C85D',
};

const LIGHT_BASE: Base = { ...platform.color, alert: '#B3261E' };

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexChannels(hex) ?? [0, 0, 0];
  return `rgba(${r},${g},${b},${alpha})`;
}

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

/**
 * A whole theme from one accent: the button text goes black or white by contrast, and the base
 * goes dark or light so the accent also reads as text on the page (eyebrows, rings).
 */
export function buildStudioTheme(accent: string, name: string): Theme {
  const safeAccent = isHexColor(accent) ? accent.toUpperCase() : DEFAULT_STUDIO_ACCENT;
  const { onAccent } = studioContrast(safeAccent);
  const dark = onAccent === '#000000';
  const base = dark ? DARK_BASE : LIGHT_BASE;
  return themeSchema.parse({
    id: STUDIO_PREVIEW_THEME_ID,
    name: name.trim() || platform.name,
    color: { ...base, accent: safeAccent, onAccent, secondary: [] },
    levels: [dark ? '#FFFFFF' : '#D4D4D2', rgba(safeAccent, 0.45), safeAccent, base.text],
    font: {
      display: 'Inter Tight',
      body: 'Geist',
      displayWeight: 700,
      upper: true,
      tracking: '-0.02em',
    },
    radius: { card: 20, inner: 12, pill: true },
    guide: { avatar: 'orb' },
    voice: platform.voice,
  });
}
