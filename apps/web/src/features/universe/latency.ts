/**
 * M1 asks for the list in under 300 ms from the last quiz tap. The User Timing marks
 * below make that measurable in DevTools or a test, at no cost to the visitor.
 */
const LAST_TAP_MARK = 'eps:quiz-last-tap';
export const UNIVERSE_MEASURE = 'eps:last-tap-to-universe';

export function markLastTap(): void {
  performance.mark(LAST_TAP_MARK);
}

/** Called once the matches are on screen; measures only after a quiz tap. */
export function measureUniverseRendered(): void {
  if (performance.getEntriesByName(LAST_TAP_MARK, 'mark').length === 0) return;
  performance.measure(UNIVERSE_MEASURE, LAST_TAP_MARK);
  performance.clearMarks(LAST_TAP_MARK);
}
