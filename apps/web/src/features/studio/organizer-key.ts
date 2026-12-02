import { useState } from 'react';

const STORAGE_KEY = 'eps.organizerKey';

function storedKey(): string {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

/**
 * The organizer key a locked Studio asks for. Kept in sessionStorage once it has worked, so it
 * lasts as long as the tab and no longer; without storage it still goes with this page's requests.
 */
export function useOrganizerKey() {
  const [key, setKey] = useState(storedKey);
  /** Called with a key the API accepted; an open Studio's empty key is not worth keeping. */
  const remember = (accepted: string) => {
    if (accepted === '') return;
    try {
      sessionStorage.setItem(STORAGE_KEY, accepted);
    } catch {
      // Storage blocked: the key stays in memory for this page.
    }
  };
  return { key, setKey, remember };
}
