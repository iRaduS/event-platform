import type { MessageTree, Messages } from './define-messages';
import { useLocale } from './locale-store';

/** The current locale's strings from a feature bundle, fully typed. */
export function useMessages<T extends MessageTree>(messages: Messages<T>): T {
  return messages[useLocale()];
}
