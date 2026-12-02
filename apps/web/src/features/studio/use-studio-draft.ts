import type { OrganizerEventCreateRequest, Theme } from '@eps/contracts';
import { useMemo, useState } from 'react';
import { useMessages } from '@/features/i18n/use-messages';
import { studioMessages } from './messages';
import { buildStudioTheme, DEFAULT_STUDIO_ACCENT } from './studio-theme';

export interface StudioDraft {
  brief: string;
  name: string;
  accent: string;
  setBrief: (brief: string) => void;
  setName: (name: string) => void;
  setAccent: (accent: string) => void;
  request: OrganizerEventCreateRequest;
  /** The preview theme; a new object only when the accent or the name changes. */
  theme: Theme;
  /** What the preview and the clasp show while the name field is empty. */
  displayName: string;
}

/** The form starts from the example brief, as in the design, so one click shows the flow. */
export function useStudioDraft(): StudioDraft {
  const m = useMessages(studioMessages);
  const [brief, setBrief] = useState(m.brief.placeholder);
  const [name, setName] = useState(m.name.placeholder);
  const [accent, setAccent] = useState(DEFAULT_STUDIO_ACCENT);
  const displayName = name.trim() || m.name.placeholder;
  const theme = useMemo(() => buildStudioTheme(accent, displayName), [accent, displayName]);

  return {
    brief,
    name,
    accent,
    setBrief,
    setName,
    setAccent,
    request: { brief, accent, name },
    theme,
    displayName,
  };
}
