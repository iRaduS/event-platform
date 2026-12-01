import type { BuiltinThemeId } from '@eps/contracts';
import { type ReactNode, useInsertionEffect } from 'react';
import { ActiveThemeContext } from './active-theme';
import { BUILTIN_THEMES } from './builtin-themes';
import { registerTheme } from './theme-registry';
import { useThemeStore } from './theme-store';

interface ThemeProviderProps {
  /** From the route: a built-in theme, or `screen` for the theme the page's data resolves. */
  source: BuiltinThemeId | 'screen';
  children: ReactNode;
}

/** Puts the active theme on `<html data-theme>`, so every token and the Brățara follow it. */
export function ThemeProvider({ source, children }: ThemeProviderProps) {
  const screenTheme = useThemeStore((s) => s.screenTheme);
  const theme =
    source === 'screen' ? (screenTheme ?? BUILTIN_THEMES.platform) : BUILTIN_THEMES[source];

  useInsertionEffect(() => {
    registerTheme(theme);
    const root = document.documentElement;
    root.dataset.theme = theme.id;
  }, [theme]);

  return <ActiveThemeContext value={theme}>{children}</ActiveThemeContext>;
}
