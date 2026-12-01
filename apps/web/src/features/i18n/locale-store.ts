import type { Locale } from '@eps/contracts';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface LocaleState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

/** Romanian by default; the choice is remembered in this browser. */
export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: 'ro',
      setLocale: (locale) => {
        set({ locale });
      },
    }),
    { name: 'eps-locale', storage: createJSONStorage(() => localStorage) },
  ),
);

export function useLocale(): Locale {
  return useLocaleStore((s) => s.locale);
}

/** BCP 47 tags for Intl formatting. */
export const INTL_LOCALE: Record<Locale, string> = { ro: 'ro-RO', en: 'en-GB' };
