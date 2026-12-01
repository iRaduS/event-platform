import { type PassportResponse, STAMP_IDS, type StampId } from '@eps/contracts';
import { levelFor } from '@/features/passport/level';

/** One browser tab is one mock session; a reload starts over, like a new visitor. */
const earned = new Map<StampId, string>();

export function passport(): PassportResponse {
  return {
    stamps: STAMP_IDS.map((id) => ({ id, earnedAt: earned.get(id) ?? null })),
    level: levelFor(earned.size),
  };
}
