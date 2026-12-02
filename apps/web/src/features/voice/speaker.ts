import { type AgentSpeechRequest, apiRoutes, type Locale } from '@eps/contracts';
import { trimForSpeech } from './speech-text';
import { cancelSynthesis, speakWithSynthesis } from './synthesis';

/** ElevenLabs answers well within this; past it, the browser's voice takes over. */
const SPEECH_TIMEOUT_MS = 6000;

interface Playback {
  controller: AbortController;
  audio?: HTMLAudioElement;
  url?: string;
}

/** One voice at a time: a new answer, the toggle or a closing panel stops the current one. */
let current: Playback | null = null;

function release(playback: Playback): void {
  playback.audio?.pause();
  if (playback.url) URL.revokeObjectURL(playback.url);
  playback.audio = undefined;
  playback.url = undefined;
}

export function stopSpeaking(): void {
  if (current) {
    current.controller.abort();
    release(current);
    current = null;
  }
  cancelSynthesis();
}

async function fetchAudio(body: AgentSpeechRequest, signal: AbortSignal): Promise<Blob | null> {
  const response = await fetch(apiRoutes.agentSpeech.path, {
    method: 'POST',
    signal: AbortSignal.any([signal, AbortSignal.timeout(SPEECH_TIMEOUT_MS)]),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  // 204: no key on the server. Anything but audio counts as unavailable too.
  const type = response.headers.get('Content-Type') ?? '';
  if (response.status !== 200 || !type.startsWith('audio/')) return null;
  return response.blob();
}

async function playBlob(playback: Playback, blob: Blob): Promise<void> {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  playback.audio = audio;
  playback.url = url;
  const done = () => {
    release(playback);
  };
  audio.addEventListener('ended', done, { once: true });
  audio.addEventListener('error', done, { once: true });
  await audio.play();
}

/**
 * Reads an answer aloud: POST /agent/speech and play the returned audio; on 204, an error or a
 * timeout, the browser's speechSynthesis in the locale's language.
 */
export async function speak(text: string, locale: Locale): Promise<void> {
  stopSpeaking();
  const spoken = trimForSpeech(text);
  if (!spoken) return;
  const playback: Playback = { controller: new AbortController() };
  current = playback;
  const superseded = () => current !== playback;

  try {
    const blob = await fetchAudio({ text: spoken, locale }, playback.controller.signal);
    if (superseded()) return;
    if (blob) {
      await playBlob(playback, blob);
      return;
    }
  } catch {
    if (superseded()) return;
    release(playback);
  }
  speakWithSynthesis(spoken, locale);
}
