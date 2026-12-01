/**
 * Prices are stored in EUR cents; the interface (and Nova's answers) show RON at this fixed demo
 * rate, labelled "curs demo" next to every price. This is the only place the rate lives.
 */
export const DEMO_RON_PER_EUR = 5;

/** Whole lei, rounded. */
export function centsToRon(cents: number): number {
  return Math.round((cents / 100) * DEMO_RON_PER_EUR);
}
