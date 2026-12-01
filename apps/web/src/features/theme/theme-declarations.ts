import type { Theme } from '@eps/contracts';

const UI_FALLBACK = 'system-ui, sans-serif';
const DISPLAY_FALLBACK = 'Impact, system-ui, sans-serif';

/** Fontsource registers variable fonts as "<Family> Variable" and static ones by family name. */
function fontStack(family: string, fallback: string): string {
  return `"${family} Variable", "${family}", ${fallback}`;
}

/** Relative luminance of a #rrggbb colour; anything else counts as dark. */
function luminance(color: string): number {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (!match) return 0;
  const [r = 0, g = 0, b = 0] = match.slice(1).map((hex) => {
    const c = parseInt(hex, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function colorScheme(theme: Theme): 'light' | 'dark' {
  return luminance(theme.color.bg) > 0.5 ? 'light' : 'dark';
}

/** The brand half of the tokens, straight from the theme (seed or API). */
export function themeDeclarations(theme: Theme): Record<string, string> {
  const { color, font, radius, levels } = theme;
  return {
    'color-scheme': colorScheme(theme),
    '--bg': color.bg,
    '--surface': color.surface,
    '--surface-2': color.surface2,
    '--accent': color.accent,
    '--on-accent': color.onAccent,
    '--text': color.text,
    '--text-2': color.muted,
    '--line': color.line,
    '--alert': color.alert,
    '--lvl-1': levels[0],
    '--lvl-2': levels[1],
    '--lvl-3': levels[2],
    '--lvl-4': levels[3],
    '--face-display': fontStack(font.display, DISPLAY_FALLBACK),
    '--face-ui': fontStack(font.body, UI_FALLBACK),
    '--display-weight': String(font.displayWeight),
    '--display-case': font.upper ? 'uppercase' : 'none',
    '--display-tracking': font.tracking,
    '--r-card': `${radius.card}px`,
    '--r-inner': `${radius.inner}px`,
  };
}
