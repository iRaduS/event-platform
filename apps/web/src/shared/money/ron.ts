import { centsToRon, type Locale } from '@eps/contracts';
import { numberFormatter } from '@/features/i18n/formatters';

export { centsToRon, DEMO_RON_PER_EUR } from '@eps/contracts';

export function formatRon(cents: number, locale: Locale): string {
  return `${numberFormatter(locale).format(centsToRon(cents))} RON`;
}
