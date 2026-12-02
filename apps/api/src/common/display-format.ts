import { centsToRon, type Locale } from '@eps/contracts';
import { VENUE_TIME_ZONE } from './venue-time.js';

const LOCALE_TAG: Record<Locale, string> = { ro: 'ro-RO', en: 'en-GB' };

/** Whole RON at the demo rate, e.g. `504 RON`, as the interface shows prices. */
export function formatRon(cents: number, locale: Locale): string {
  return formatWholeRon(centsToRon(cents), locale);
}

/** A group total as the screen computes it: the rounded unit price times the quantity. */
export function formatRonTimes(unitCents: number, qty: number, locale: Locale): string {
  return formatWholeRon(centsToRon(unitCents) * qty, locale);
}

function formatWholeRon(ron: number, locale: Locale): string {
  return `${new Intl.NumberFormat(LOCALE_TAG[locale]).format(ron)} RON`;
}

/** An event's days in venue time, e.g. `15 – 18 iulie 2027`. */
export function formatDateRange(startIso: string, endIso: string, locale: Locale): string {
  const format = new Intl.DateTimeFormat(LOCALE_TAG[locale], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: VENUE_TIME_ZONE,
  });
  return format.formatRange(new Date(startIso), new Date(endIso));
}

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], {
    day: 'numeric',
    month: 'long',
    timeZone: VENUE_TIME_ZONE,
  }).format(new Date(iso));
}

/** `a, b și c` / `a, b and c`. */
export function formatList(items: readonly string[], locale: Locale): string {
  return new Intl.ListFormat(LOCALE_TAG[locale], { type: 'conjunction' }).format(items);
}
