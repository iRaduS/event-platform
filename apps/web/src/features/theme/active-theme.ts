import type { Theme } from '@eps/contracts';
import { createContext, use } from 'react';
import { BUILTIN_THEMES } from './builtin-themes';

export const ActiveThemeContext = createContext<Theme>(BUILTIN_THEMES.platform);

/** The theme of the nearest `ThemeProvider` or `ThemeScope`. */
export function useActiveTheme(): Theme {
  return use(ActiveThemeContext);
}
