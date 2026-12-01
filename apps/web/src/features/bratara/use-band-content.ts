import type { Activity } from './activity';
import type { BandContent } from './band-content';
import { useHoldCountdown } from './use-hold-countdown';

interface ResolvedBand {
  content: BandContent | undefined;
  announcement: string;
}

/** Turns the store's current activity into band text and the live-region announcement. */
export function useBandContent(activity: Activity | undefined): ResolvedBand {
  const countdown = useHoldCountdown(activity?.kind === 'hold' ? activity : undefined);
  if (!activity) return { content: undefined, announcement: '' };

  const shared = {
    kind: activity.kind,
    line2: activity.line2,
    icon: activity.icon,
    action: activity.action,
    avatarState: activity.avatarState ?? (activity.kind === 'reward' ? 'celebrating' : 'idle'),
    avatarAway: activity.avatarAway ?? false,
  } as const;

  if (activity.kind === 'hold') {
    return {
      content: {
        ...shared,
        line1: countdown?.line1 ?? '',
        progress: countdown?.progress,
        urgent: countdown?.urgent,
      },
      announcement: countdown?.announcement ?? '',
    };
  }

  const progress = activity.kind === 'expired' ? 0 : undefined;
  return {
    content: { ...shared, line1: activity.line1, progress },
    announcement: activity.announce ?? [activity.line1, activity.line2].filter(Boolean).join(' · '),
  };
}
