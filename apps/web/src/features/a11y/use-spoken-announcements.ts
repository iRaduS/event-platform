import { useEffect, useRef } from 'react';
import { useLocale } from '@/features/i18n/locale-store';
import { speakWithSynthesis } from '@/features/voice/synthesis';
import { useA11yStore } from './a11y-store';

/**
 * In "Mod accesibil" the Brățara's live-region announcements are also spoken, as the
 * prototype's announce() does. Only a new announcement speaks, never the one already shown.
 */
export function useSpokenAnnouncements(announcement: string): void {
  const enabled = useA11yStore((s) => s.enabled);
  const locale = useLocale();
  const last = useRef(announcement);

  useEffect(() => {
    if (announcement === last.current) return;
    last.current = announcement;
    if (enabled && announcement) speakWithSynthesis(announcement, locale, false);
  }, [announcement, enabled, locale]);
}
