import type { Locale } from '@eps/contracts';
import { SPEECH_LANG } from './speech-text';

export function hasSynthesis(): boolean {
  return 'speechSynthesis' in window;
}

/** A voice for the language, when the browser has one installed; otherwise the default. */
function voiceFor(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const base = lang.slice(0, 2);
  return voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.startsWith(base));
}

/**
 * The browser's own voice: the fallback without an ElevenLabs key, and the a11y announcer.
 * Announcements queue (`interrupt: false`) so they never cut Nova off mid-answer.
 */
export function speakWithSynthesis(text: string, locale: Locale, interrupt = true): void {
  if (!hasSynthesis() || !text) return;
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LANG[locale];
  const voice = voiceFor(utterance.lang);
  if (voice) utterance.voice = voice;
  if (interrupt) synth.cancel();
  synth.speak(utterance);
}

export function cancelSynthesis(): void {
  if (hasSynthesis()) window.speechSynthesis.cancel();
}
