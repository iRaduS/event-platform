import { centsToRon, type Locale } from '@eps/contracts';
import { numberFormatter } from '@/features/i18n/formatters';

export { centsToRon, DEMO_RON_PER_EUR } from '@eps/contracts';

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
