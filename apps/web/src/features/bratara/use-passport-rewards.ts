import type { PassportResponse } from '@eps/contracts';
import { Stamp, Triangle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useMessages } from '@/features/i18n/use-messages';
import { passportMessages } from '@/features/passport/messages';
import { earnedCount, usePassport } from '@/features/passport/use-passport';
import { brataraMessages } from './messages';
import { useBrataraStore } from './store';

const REWARD_VISIBLE_MS = 2500;

/**
 * Stamps are recorded by the server; whenever a fresh passport shows new ones, they pass
 * through the Brățara in passport order, then the level-up. The first load is the baseline.
 */
export function usePassportRewards(): void {
  const { data } = usePassport();
  const push = useBrataraStore((s) => s.push);
  const m = useMessages(brataraMessages);
  const p = useMessages(passportMessages);
  const previous = useRef<PassportResponse | undefined>(undefined);

  useEffect(() => {
    if (!data) return;
    const before = previous.current;
    previous.current = data;
    if (!before) return;

    const earnedBefore = new Set(before.stamps.filter((s) => s.earnedAt).map((s) => s.id));
    let count = earnedCount(before);
    for (const stamp of data.stamps) {
      if (!stamp.earnedAt || earnedBefore.has(stamp.id)) continue;
      count += 1;
      push({
        id: `reward:stamp:${stamp.id}`,
        kind: 'reward',
        icon: Stamp,
        line1: m.reward.stamp(p.stamps[stamp.id].name),
        line2: p.stampsOf(count),
        visibleForMs: REWARD_VISIBLE_MS,
      });
    }
    if (data.level > before.level) {
      push({
        id: `reward:level:${data.level}`,
        kind: 'reward',
        icon: Triangle,
        line1: m.reward.level(p.levelName(data.level)),
        line2: p.levelOf(data.level),
        visibleForMs: REWARD_VISIBLE_MS,
      });
    }
  }, [data, push, m, p]);
}
