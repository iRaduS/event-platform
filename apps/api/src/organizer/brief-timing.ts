import { normalizeText } from '../common/normalize-text.js';

const NUMBER_WORDS: Record<string, number> = {
  o: 1,
  un: 1,
  one: 1,
  doua: 2,
  doi: 2,
  two: 2,
  trei: 3,
  three: 3,
  patru: 4,
  four: 4,
};

/** The months of the 2027 season, in both languages. */
const MONTHS: Record<string, number> = {
  iunie: 6,
  june: 6,
  iulie: 7,
  july: 7,
  august: 8,
  septembrie: 9,
  september: 9,
};

const LATE = [' final ', ' sfarsit', ' end of ', ' late '];

export interface BriefTiming {
  /** 1 to 4, when the brief names a length ("3 zile", "două nopți", "two nights"). */
  days?: number;
  /** 6 to 9, when the brief names a season month. */
  month?: number;
  /** "la final de august", "end of July": the month's last free weekend, not its first. */
  late: boolean;
}

/** The length and month an organizer's brief asks for, so the event lands where they said. */
export function briefTiming(brief: string): BriefTiming {
  const text = ` ${normalizeText(brief)} `;
  const span = / (\d+|[a-z]+) (?:de )?(?:zile|zi|nopti|noapte|days?|nights?) /.exec(text);
  const count = span?.[1] === undefined ? undefined : Number(span[1]) || NUMBER_WORDS[span[1]];
  const month = Object.entries(MONTHS).find(([word]) => text.includes(` ${word} `))?.[1];
  return {
    days: count !== undefined && count >= 1 ? Math.min(count, 4) : undefined,
    month,
    late: LATE.some((word) => text.includes(word)),
  };
}
