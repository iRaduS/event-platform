import type { Locale } from '@eps/contracts';
import { INTL_LOCALE } from './locale-store';

/** Intl formatters are costly to build; each configuration is made once and reused. */
const cache = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat>();

export function dateFormatter(
  locale: Locale | 'iso',
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `date:${locale}:${JSON.stringify(options)}`;
  let formatter = cache.get(key);
  if (!(formatter instanceof Intl.DateTimeFormat)) {
    // 'iso' is en-CA, whose short date is YYYY-MM-DD.
    formatter = new Intl.DateTimeFormat(locale === 'iso' ? 'en-CA' : INTL_LOCALE[locale], options);
    cache.set(key, formatter);
  }
  return formatter;
}

export function numberFormatter(locale: Locale): Intl.NumberFormat {
  const key = `number:${locale}`;
  let formatter = cache.get(key);
  if (!(formatter instanceof Intl.NumberFormat)) {
    formatter = new Intl.NumberFormat(INTL_LOCALE[locale]);
    cache.set(key, formatter);
  }
  return formatter;
}
