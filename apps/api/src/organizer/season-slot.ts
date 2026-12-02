import type { CatalogEvent } from '@eps/contracts';
import { addDays } from '../weather/venue-dates.js';

export interface Season {
  start: string;
  end: string;
}

const FRIDAY = 5;

/**
 * The first weekend (from Friday) in the season that no festival in the Arena occupies, so a new
 * event never lands on top of a seeded one. Falls back to the season's last possible start.
 */
export function freeArenaSlot(season: Season, catalog: readonly CatalogEvent[], days: number) {
  const busy = catalog
    .filter((event) => event.zone === 'arena' && event.kind === 'festival')
    .map((event) => ({ first: event.startsAt.slice(0, 10), last: event.endsAt.slice(0, 10) }));
  let first = season.start;
  while (new Date(`${first}T00:00:00Z`).getUTCDay() !== FRIDAY) first = addDays(first, 1);
  for (; addDays(first, days - 1) <= season.end; first = addDays(first, 7)) {
    const last = addDays(first, days - 1);
    if (busy.every((event) => event.last < first || event.first > last)) return { first, last };
  }
  const last = season.end;
  return { first: addDays(last, -(days - 1)), last };
}
