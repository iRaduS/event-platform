import { AGENT_SPEECH_MAX_CHARS, type Locale } from '@eps/contracts';

/** Speech languages: the task names en-US for English speech, not the en-GB used for dates. */
export const SPEECH_LANG: Record<Locale, string> = { ro: 'ro-RO', en: 'en-US' };

const SENTENCE_END = /[.!?…](?=\s|$)/g;

/**
 * At most `max` characters, cut after the last whole sentence that fits; a single sentence
 * longer than that is cut at a word and ends with an ellipsis.
 */
export function trimForSpeech(text: string, max = AGENT_SPEECH_MAX_CHARS): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const head = clean.slice(0, max);
  const ends = Array.from(head.matchAll(SENTENCE_END), (match) => match.index);
  const lastEnd = ends.at(-1);
  if (lastEnd !== undefined) return head.slice(0, lastEnd + 1);
  const words = head.slice(0, max - 1);
  const space = words.lastIndexOf(' ');
  return `${(space > 0 ? words.slice(0, space) : words).trimEnd()}…`;
}
