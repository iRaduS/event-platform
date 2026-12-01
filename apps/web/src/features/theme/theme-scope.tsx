import type { Theme } from '@eps/contracts';
import { type ComponentProps, useInsertionEffect } from 'react';
import { ActiveThemeContext } from './active-theme';
import { registerTheme } from './theme-registry';

interface ThemeScopeProps extends ComponentProps<'div'> {
  theme: Theme;
}

/** A subtree in its own theme, e.g. a Beach, Please! card inside the Nibiru universe. */
export function ThemeScope({ theme, ...props }: ThemeScopeProps) {
  useInsertionEffect(() => {
    registerTheme(theme);
  }, [theme]);

  return (
    <ActiveThemeContext value={theme}>
      <div data-theme={theme.id} {...props} />
    </ActiveThemeContext>
  );
}
