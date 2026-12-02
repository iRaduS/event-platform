import { useHoldStore } from '@/features/checkout/hold-store';
import { useMessages } from '@/features/i18n/use-messages';
import { useClock } from '@/shared/use-clock';
import type { HoldActivity } from './activity';
import { brataraMessages } from './messages';

const URGENT_MS = 2 * 60_000;

type ThresholdKey = 'thirtySeconds' | 'oneMinute' | 'twoMinutes' | 'fiveMinutes';

/** Ascending, so the first match is the tightest threshold crossed. */
const THRESHOLDS: readonly { seconds: number; key: ThresholdKey }[] = [
  { seconds: 30, key: 'thirtySeconds' },
  { seconds: 60, key: 'oneMinute' },
  { seconds: 120, key: 'twoMinutes' },
  { seconds: 300, key: 'fiveMinutes' },
];

function clockText(totalSeconds: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(totalSeconds / 60))}:${pad(totalSeconds % 60)}`;
}

export interface HoldCountdown {
  line1: string;
  progress: number;
  urgent: boolean;
  /** Changes only when a threshold is crossed, so screen readers hear it once. */
  announcement: string | undefined;
}

/** Time left on a hold: the server's `expiresAt` against the server's clock, as seen from here. */
export function useHoldCountdown(hold: HoldActivity | undefined): HoldCountdown | undefined {
  const m = useMessages(brataraMessages);
  const now = useClock(hold !== undefined);
  const clockOffsetMs = useHoldStore((s) => s.clockOffsetMs);
  if (!hold) return undefined;

  const remainingMs = Math.max(0, Date.parse(hold.expiresAt) - (now + clockOffsetMs));
  // `now` is floored to the second, so flooring the difference lands on the true ceiling.
  const seconds = Math.floor(remainingMs / 1000);
  const crossed = THRESHOLDS.find((t) => seconds <= t.seconds);
  return {
    line1: m.hold.left(clockText(seconds)),
    progress: remainingMs / hold.durationMs,
    urgent: remainingMs < URGENT_MS,
    announcement: crossed ? m.hold.remaining(m.hold[crossed.key]) : hold.announce,
  };
}
