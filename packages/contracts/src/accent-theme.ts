import { hexChannels, readableOn } from './color.js';
import { type Theme, type ThemeColors, themeSchema } from './theme.js';

type Base = Omit<ThemeColors, 'accent' | 'onAccent' | 'secondary'>;

const DARK_BASE: Base = {
  bg: '#000000',
  surface: '#121212',
  surface2: '#0A0A0A',
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.66)',
  line: 'rgba(255,255,255,0.12)',
  alert: '#F4C85D',
};

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexChannels(hex) ?? [0, 0, 0];
  return `rgba(${String(r)},${String(g)},${String(b)},${String(alpha)})`;
}

export interface AccentThemeInput {
  id: string;
  name: string;
  /** #rrggbb, already validated. */
  accent: string;
  voice: string;
  /** The light base for dark accents. */
  platform: Theme;
}

/**
 * A whole Organizer Studio theme from one accent. Text on the accent goes black or white by
 * contrast, and the base goes dark or light so the accent also reads as text on the page. The
 * Studio preview and the saved organizer both use this, so the event looks like the preview.
 */
export function themeFromAccent({ id, name, accent, voice, platform }: AccentThemeInput): Theme {
  const safeAccent = accent.toUpperCase();
  const onAccent = readableOn(safeAccent).color;
  const dark = onAccent === '#000000';
  const base: Base = dark ? DARK_BASE : { ...platform.color, alert: '#B3261E' };
  return themeSchema.parse({
    id,
    name,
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
    voice,
  });
}
