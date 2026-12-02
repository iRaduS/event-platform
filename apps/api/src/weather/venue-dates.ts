import { toVenueIso } from '../common/venue-time.js';

/** Calendar dates (`YYYY-MM-DD`) at the venue; arithmetic runs on UTC midnights. */
export function addDays(date: string, days: number): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

export function datesBetween(first: string, last: string): string[] {
  const dates: string[] = [];
  for (let date = first; date <= last; date = addDays(date, 1)) dates.push(date);
  return dates;
}

export function todayAtVenue(now = new Date()): string {
  return toVenueIso(now).slice(0, 10);
}

/** An event's `startsAt` is venue time, so its first 10 characters are the local date. */
export function venueDate(venueIso: string): string {
  return venueIso.slice(0, 10);
}

/** `HH:MM` of a venue-time ISO string. */
export function venueTime(venueIso: string): string {
  return venueIso.slice(11, 16);
}
