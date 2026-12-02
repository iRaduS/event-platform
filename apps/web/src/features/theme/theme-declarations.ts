import { contrastRatio, hexChannels, luminance, type Theme } from '@eps/contracts';

const UI_FALLBACK = 'system-ui, sans-serif';
const DISPLAY_FALLBACK = 'Impact, system-ui, sans-serif';

/** WCAG 1.4.11: a focus indicator needs 3:1 against what it sits on. */
const FOCUS_MIN_CONTRAST = 3;

/**
 * "Mod accesibil": stronger secondary text and hairlines, per scheme, from
 * design/project/eps-tokens.css (`[data-a11y="on"]`). Text and line tokens, not brand colours.
 */
const A11Y_TOKENS = {
  dark: {
    text2: 'rgba(255,255,255,0.92)',
    text3: 'rgba(255,255,255,0.84)',
    line: 'rgba(255,255,255,0.38)',
  },
  light: { text2: 'rgba(0,0,0,0.9)', text3: 'rgba(0,0,0,0.82)', line: 'rgba(0,0,0,0.4)' },
} as const;

/** Fontsource registers variable fonts as "<Family> Variable" and static ones by family name. */
function fontStack(family: string, fallback: string): string {
  return `"${family} Variable", "${family}", ${fallback}`;
}

function colorScheme(theme: Theme): 'light' | 'dark' {
  return luminance(theme.color.bg) > 0.5 ? 'light' : 'dark';
}

/** The accent rings focus where it reads on the page; otherwise the text colour does. */
function focusRing({ accent, bg, text }: Theme['color']): string {
  const measurable = hexChannels(accent) !== null && hexChannels(bg) !== null;
  return measurable && contrastRatio(accent, bg) >= FOCUS_MIN_CONTRAST ? accent : text;
}

/** The brand half of the tokens, straight from the theme (seed or API). */
export function themeDeclarations(theme: Theme): Record<string, string> {
  const { color, font, radius, levels } = theme;
  const scheme = colorScheme(theme);
  const a11y = A11Y_TOKENS[scheme];
  return {
    'color-scheme': scheme,
    '--bg': color.bg,
    '--surface': color.surface,
    '--surface-2': color.surface2,
    '--accent': color.accent,
    '--on-accent': color.onAccent,
    '--text': color.text,
    '--text-2': color.muted,
    '--line': color.line,
    '--alert': color.alert,
    '--focus-ring': focusRing(color),
    '--a11y-text-2': a11y.text2,
    '--a11y-text-3': a11y.text3,
    '--a11y-line': a11y.line,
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
