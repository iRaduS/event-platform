import type { Theme } from '@eps/contracts';
import { themeDeclarations } from './theme-declarations';

const rules = new Map<string, CSSStyleRule>();
const written = new Map<string, string>();
let sheet: CSSStyleSheet | null = null;

function themeSheet(): CSSStyleSheet {
  if (sheet) return sheet;
  const style = document.createElement('style');
  style.dataset.epsThemes = '';
  document.head.append(style);
  if (!style.sheet) throw new Error('Theme stylesheet did not attach');
  sheet = style.sheet;
  return sheet;
}

function ruleFor(themeId: string): CSSStyleRule {
  const existing = rules.get(themeId);
  if (existing) return existing;
  const target = themeSheet();
  // Theme ids are validated slugs (contracts idSchema), so the selector cannot break out.
  const index = target.insertRule(`[data-theme="${themeId}"] {}`, target.cssRules.length);
  const rule = target.cssRules[index];
  if (!(rule instanceof CSSStyleRule)) throw new Error('Theme rule was not a style rule');
  rules.set(themeId, rule);
  return rule;
}

/**
 * Writes a theme's brand tokens under `[data-theme="<id>"]`. Values go through the CSSOM,
 * not string concatenation, so a Studio accent cannot inject CSS.
 */
export function registerTheme(theme: Theme): void {
  const declarations = Object.entries(themeDeclarations(theme));
  const signature = JSON.stringify(declarations);
  // Every card of the same brand registers the same theme; rewriting it would restyle the page.
  if (written.get(theme.id) === signature) return;
  written.set(theme.id, signature);
  const rule = ruleFor(theme.id);
  for (const [property, value] of declarations) {
    rule.style.setProperty(property, value);
  }
}
