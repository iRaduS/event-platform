import type { Theme } from '@eps/contracts';
import { themeDeclarations } from './theme-declarations';

const rules = new Map<string, CSSStyleRule>();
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
  const rule = ruleFor(theme.id);
  for (const [property, value] of Object.entries(themeDeclarations(theme))) {
    rule.style.setProperty(property, value);
  }
}
