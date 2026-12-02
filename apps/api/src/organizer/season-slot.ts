import type { CatalogEvent } from '@eps/contracts';
import { addDays } from '../weather/venue-dates.js';

export interface Season {
  start: string;
  end: string;
}

export interface SlotWish {
  month?: number;
  late: boolean;
}

interface Slot {
  first: string;
  last: string;
}

const FRIDAY = 5;

function freeWeekends(season: Season, catalog: readonly CatalogEvent[], days: number): Slot[] {
  const busy = catalog
    .filter((event) => event.zone === 'arena' && event.kind === 'festival')
    .map((event) => ({ first: event.startsAt.slice(0, 10), last: event.endsAt.slice(0, 10) }));
  let first = season.start;
  while (new Date(`${first}T00:00:00Z`).getUTCDay() !== FRIDAY) first = addDays(first, 1);
  const slots: Slot[] = [];
  for (; addDays(first, days - 1) <= season.end; first = addDays(first, 7)) {
    const last = addDays(first, days - 1);
    if (busy.every((event) => event.last < first || event.first > last))
      slots.push({ first, last });
  }
  return slots;
}

/**
 * A weekend (from Friday) in the season that no Arena festival occupies, so a new event never lands
 * on top of a seeded one: in the month the brief asked for when one is free (its last weekend for
 * "late"), else the first free one, else the season's last possible start.
 */
export function freeArenaSlot(
  season: Season,
  catalog: readonly CatalogEvent[],
  days: number,
  wish: SlotWish = { late: false },
): Slot {
  const slots = freeWeekends(season, catalog, days);
  const inMonth = slots.filter((slot) => Number(slot.first.slice(5, 7)) === wish.month);
  const pick = wish.late ? inMonth.at(-1) : inMonth[0];
  const fallback = slots[0] ?? { first: addDays(season.end, -(days - 1)), last: season.end };
  return pick ?? fallback;
}
