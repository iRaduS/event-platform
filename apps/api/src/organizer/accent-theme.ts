import { type Theme, themeSchema } from '@eps/contracts';

const BLACK = '#000000';
const WHITE = '#FFFFFF';
/** The two alert colors of the built-in themes; the one farther from the accent is used. */
const ALERTS = ['#F4C85D', '#FF6A60'] as const;

function channels(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** WCAG relative luminance. */
function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

function distance(a: string, b: string): number {
  const [x, y] = [channels(a), channels(b)];
  return x.reduce((sum, channel, i) => sum + (channel - (y[i] ?? 0)) ** 2, 0);
}

function withAlpha(hex: string, alpha: number): string {
  return `rgba(${channels(hex).join(',')},${String(alpha)})`;
}

/**
 * A full theme from one accent on a dark base like NIBIRU's: text on the accent is black or
 * white, whichever contrasts more. Fonts come from the packages the web already ships.
 */
export function themeFromAccent(id: string, name: string, accentHex: string, voice: string): Theme {
  const accent = accentHex.toUpperCase();
  const onAccent = contrast(accent, BLACK) >= contrast(accent, WHITE) ? BLACK : WHITE;
  const alert = [...ALERTS].sort((a, b) => distance(b, accent) - distance(a, accent))[0];
  return themeSchema.parse({
    id,
    name,
    color: {
      bg: BLACK,
      surface: '#111111',
      surface2: '#0A0A0A',
      accent,
      onAccent,
      text: WHITE,
      muted: 'rgba(255,255,255,0.66)',
      line: 'rgba(255,255,255,0.12)',
      alert,
      secondary: [],
    },
    levels: [WHITE, withAlpha(accent, 0.45), accent, alert],
    font: {
      display: 'Inter Tight',
      body: 'Inter Tight',
      displayWeight: 700,
      upper: true,
      tracking: '-0.02em',
    },
    radius: { card: 20, inner: 12, pill: true },
    guide: { avatar: 'orb' },
    voice,
  });
}
