/** The slice of Web Speech recognition Nova uses; the DOM typings ship only its events. */
export interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type RecognitionConstructor = new () => Recognition;

interface SpeechWindow {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
}

/** Chrome and Safari prefix it; Firefox has none, and then the mic button is not rendered. */
export function recognitionConstructor(): RecognitionConstructor | undefined {
  const speechWindow = window as Window & SpeechWindow;
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

export type MicError = 'denied' | 'noSpeech' | 'failed';

export function micErrorOf(event: SpeechRecognitionErrorEvent): MicError | null {
  if (event.error === 'aborted') return null;
  if (event.error === 'not-allowed' || event.error === 'service-not-allowed') return 'denied';
  if (event.error === 'no-speech') return 'noSpeech';
  return 'failed';
}
