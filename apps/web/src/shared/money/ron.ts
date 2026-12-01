import type { Locale } from '@eps/contracts';
import { numberFormatter } from '@/features/i18n/formatters';

/**
 * The API speaks EUR cents; the design shows RON. This fixed demo rate is the only place
 * the conversion lives, and every price on screen carries the "curs demo" label.
 */
export const DEMO_RON_PER_EUR = 5;

/** Whole lei, rounded. */
export function centsToRon(cents: number): number {
  return Math.round((cents / 100) * DEMO_RON_PER_EUR);
}

export function formatRon(cents: number, locale: Locale): string {
  return `${numberFormatter(locale).format(centsToRon(cents))} RON`;
}
