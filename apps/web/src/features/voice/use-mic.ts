import { Mic } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useBrataraStore } from '@/features/bratara/store';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { voiceMessages } from './messages';
import { type MicError, micErrorOf, type Recognition, recognitionConstructor } from './recognition';
import { stopSpeaking } from './speaker';
import { SPEECH_LANG } from './speech-text';

/** Shares Nova's band slot, so her next turn replaces it in place. */
const NOVA_ACTIVITY_ID = 'nova';

interface MicOptions {
  /** Partial words while the person speaks, for the text field. */
  onInterim: (text: string) => void;
  /** The final transcript, sent as the question. */
  onFinal: (text: string) => void;
}

/** Web Speech recognition in the locale's language, with the design's "Nova · ascultă" state. */
export function useMic({ onInterim, onFinal }: MicOptions) {
  const m = useMessages(voiceMessages);
  const locale = useLocale();
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<MicError | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const supported = recognitionConstructor() !== undefined;

  useEffect(() => () => recognition.current?.abort(), []);

  const start = () => {
    const Constructor = recognitionConstructor();
    if (!Constructor || recognition.current) return;
    stopSpeaking();
    setError(null);
    const r = new Constructor();
    r.lang = SPEECH_LANG[locale];
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    let heard = false;
    r.onresult = (event) => {
      const results = Array.from(event.results);
      const text = results
        .map((result) => result[0]?.transcript ?? '')
        .join('')
        .trim();
      if (results.at(-1)?.isFinal && text) {
        heard = true;
        onFinal(text);
      } else {
        onInterim(text);
      }
    };
    r.onerror = (event) => {
      setError(micErrorOf(event));
    };
    const finish = () => {
      recognition.current = null;
      setListening(false);
      if (!heard) useBrataraStore.getState().dismiss(NOVA_ACTIVITY_ID);
    };
    r.onend = finish;
    recognition.current = r;
    setListening(true);
    useBrataraStore.getState().push({
      id: NOVA_ACTIVITY_ID,
      kind: 'nova',
      icon: Mic,
      line1: m.listening.line1,
      line2: m.listening.line2,
      avatarState: 'listening',
    });
    try {
      r.start();
    } catch {
      setError('failed');
      finish();
    }
  };

  const stop = () => {
    recognition.current?.stop();
  };

  return { supported, listening, error, start, stop };
}
