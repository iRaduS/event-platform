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
  return formatRonAmount(centsToRon(cents), locale);
}

/** Several tickets: the rounded unit price times the count, so totals match the prices shown. */
export function ronTimes(unitCents: number, qty: number): number {
  return centsToRon(unitCents) * qty;
}

export function formatRonAmount(ron: number, locale: Locale): string {
  return `${numberFormatter(locale).format(ron)} RON`;
}

/** "10 lei acum + rate": the design's instalment plan starts with a fixed 10 lei deposit. */
export const INSTALMENT_DEPOSIT_RON = 10;
