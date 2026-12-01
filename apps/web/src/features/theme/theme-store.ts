import type { Theme } from '@eps/contracts';
import { useEffect } from 'react';
import { create } from 'zustand';

interface ThemeState {
  /** Theme supplied by the current screen's data (event, ticket, Studio preview). */
  screenTheme: Theme | null;
  setScreenTheme: (theme: Theme | null) => void;
}

export const useThemeStore = create<ThemeState>()((set) => ({
  screenTheme: null,
  setScreenTheme: (screenTheme) => {
    set({ screenTheme });
  },
}));

/**
 * A screen whose route handle says `theme: 'screen'` hands its theme here, usually
 * `event.theme` as resolved by the API. Until it arrives the shell stays on `platform`.
 */
export function useScreenTheme(theme: Theme | undefined): void {
  const setScreenTheme = useThemeStore((s) => s.setScreenTheme);
  useEffect(() => {
    setScreenTheme(theme ?? null);
    return () => {
      setScreenTheme(null);
    };
  }, [theme, setScreenTheme]);
}
