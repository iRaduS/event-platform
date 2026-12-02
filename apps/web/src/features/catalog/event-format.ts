import type { CatalogEvent, Locale, Tier } from '@eps/contracts';
import { venue } from '@data/seed_facts.json';
import { dateFormatter } from '@/features/i18n/formatters';

const zones = new Map(venue.zones.map((z) => [z.id, z.name]));

/** "15–18 iulie 2027", in the venue's time zone. */
export function formatDateRange(
  event: Pick<CatalogEvent, 'startsAt' | 'endsAt'>,
  locale: Locale,
): string {
  const format = dateFormatter(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: venue.timezone,
  });
  return format.formatRange(new Date(event.startsAt), new Date(event.endsAt));
}

/** "15 decembrie", in the venue's time zone. */
export function formatDayMonth(iso: string, locale: Locale): string {
  const format = dateFormatter(locale, { day: 'numeric', month: 'long', timeZone: venue.timezone });
  return format.format(new Date(iso));
}

/** "17:00", local time at the venue. */
export function formatVenueTime(iso: string, locale: Locale): string {
  const format = dateFormatter(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: venue.timezone,
  });
  return format.format(new Date(iso));
}

/** Zone name from the seed venue; synthetic demo zones fall back to their id. */
export function placeName(event: Pick<CatalogEvent, 'zone'>): string {
  const zone = zones.get(event.zone) ?? event.zone;
  return `${zone}, ${venue.town}`;
}

/** The cheapest tier still on sale, which sets the "from" price. */
export function cheapestTier(event: CatalogEvent): Tier | undefined {
  return event.tiers
    .filter((t) => t.available > 0)
    .reduce<Tier | undefined>(
      (min, t) => (!min || t.totalCents < min.totalCents ? t : min),
      undefined,
    );
}

/** Calendar days an event spans, in the venue's time zone. */
export function dayCount(event: CatalogEvent): number {
  const calendar = dateFormatter('iso', { timeZone: venue.timezone });
  const dayOf = (iso: string) => calendar.format(new Date(iso));
  const days = (Date.parse(dayOf(event.endsAt)) - Date.parse(dayOf(event.startsAt))) / 86_400_000;
  return Math.round(days) + 1;
}
