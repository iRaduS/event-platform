import { useEffect } from 'react';
import type { Activity } from './activity';
import { useBrataraStore } from './store';

/** Rewards and alerts leave on their own once they have been on screen long enough. */
export function useDismissAfterVisible(activity: Activity | undefined): void {
  const dismiss = useBrataraStore((s) => s.dismiss);
  const id = activity?.id;
  const visibleForMs = activity?.visibleForMs;
  useEffect(() => {
    if (id === undefined || visibleForMs === undefined) return;
    const timer = setTimeout(() => {
      dismiss(id);
    }, visibleForMs);
    return () => {
      clearTimeout(timer);
    };
  }, [id, visibleForMs, dismiss]);
}

/** Ctrl/Cmd+K opens and closes the expanded Brățara from anywhere. */
export function useBrataraHotkey(): void {
  const toggle = useBrataraStore((s) => s.toggle);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [toggle]);
}
