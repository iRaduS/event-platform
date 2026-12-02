import type { Locale } from '@eps/contracts';
import { useEffect } from 'react';
import { useBrataraStore } from '@/features/bratara/store';
import { speak, stopSpeaking } from './speaker';
import { useVoiceStore } from './voice-store';

/** Closing the Brățara silences Nova; so does leaving the app shell. */
export function useStopVoiceOnClose(): void {
  useEffect(() => {
    const unsubscribe = useBrataraStore.subscribe((state, previous) => {
      if (previous.expanded && !state.expanded) stopSpeaking();
    });
    return () => {
      unsubscribe();
      stopSpeaking();
    };
  }, []);
}

/** A finished answer, read aloud only when the person has turned the voice on. */
export function readAnswer(answer: string, locale: Locale): void {
  if (useVoiceStore.getState().enabled) void speak(answer, locale);
}
