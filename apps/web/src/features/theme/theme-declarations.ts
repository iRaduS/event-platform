import type { Theme } from '@eps/contracts';
import { luminance } from './contrast';

const UI_FALLBACK = 'system-ui, sans-serif';
const DISPLAY_FALLBACK = 'Impact, system-ui, sans-serif';

/** Fontsource registers variable fonts as "<Family> Variable" and static ones by family name. */
function fontStack(family: string, fallback: string): string {
  return `"${family} Variable", "${family}", ${fallback}`;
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
