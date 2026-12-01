import type { Locale } from '@eps/contracts';

/** A message is text, a list of texts, or a function when it takes values (counts, names). */
type Message = string | readonly string[] | ((...args: never[]) => string);

export interface MessageTree {
  [key: string]: Message | MessageTree;
}

export type Messages<T extends MessageTree> = Record<Locale, T>;

/**
 * Declares a feature's strings: Romanian is the source of truth and English must have
 * exactly the same keys and function signatures, checked by the compiler.
 */
export function defineMessages<T extends MessageTree>(ro: T, en: NoInfer<T>): Messages<T> {
  return { ro, en };
}
