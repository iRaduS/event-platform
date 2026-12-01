import type { PassportLevel } from '@eps/contracts';

/** The design's `levelFor`: 5 stamps → 4, 3+ → 3, 2 → 2, else 1. The server uses the same rule. */
export function levelFor(stampCount: number): PassportLevel {
  if (stampCount >= 5) return 4;
  if (stampCount >= 3) return 3;
  if (stampCount >= 2) return 2;
  return 1;
}

const NEXT_LEVEL_AT = [2, 3, 5];

/** Stamps needed to reach the next level, or null at the top. */
export function stampsToNextLevel(level: PassportLevel, stampCount: number): number | null {
  const nextAt = NEXT_LEVEL_AT[level - 1];
  return nextAt === undefined ? null : nextAt - stampCount;
}

/** `var(--lvl-n)`: the stripe, badge and visor colour of a level, from `theme.levels`. */
export function levelColor(level: PassportLevel): string {
  return `var(--lvl-${level})`;
}
