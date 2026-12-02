/** Every event is at the NIBIRU venue in Costinești (seed_facts.json → venue.timezone). */
export const VENUE_TIME_ZONE = 'Europe/Bucharest';

const venueClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: VENUE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZoneName: 'longOffset',
});

/**
 * ISO 8601 in venue time, e.g. `2027-07-07T17:00:00+03:00`: the same instant as UTC, but its
 * date and hour read as the event's local ones.
 */
export function toVenueIso(date: Date): string {
  const parts = new Map(venueClock.formatToParts(date).map((p) => [p.type, p.value]));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.get(type) ?? '';
  // `longOffset` prints `GMT+03:00`, or plain `GMT` at UTC+0.
  const offset = part('timeZoneName').replace('GMT', '') || '+00:00';
  const day = `${part('year')}-${part('month')}-${part('day')}`;
  return `${day}T${part('hour')}:${part('minute')}:${part('second')}${offset}`;
}
