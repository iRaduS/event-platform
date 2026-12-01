import { useEffect, useEffectEvent } from 'react';
import { useBrataraStore } from '@/features/bratara/store';
import { useMessages } from '@/features/i18n/use-messages';
import { checkoutMessages } from './messages';

const EXPIRED_ACTIVITY_ID = 'hold-expired';

/** At checkout an expired hold stays in the Brățara with "Rezervă din nou" until acted on. */
export function useExpiredBand(expired: boolean, onHoldAgain: () => void): void {
  const m = useMessages(checkoutMessages).band;
  const push = useBrataraStore((s) => s.push);
  const dismiss = useBrataraStore((s) => s.dismiss);
  const holdAgain = useEffectEvent(onHoldAgain);
  const again = useMessages(checkoutMessages).expired.again;

  useEffect(() => {
    if (!expired) return;
    push({
      id: EXPIRED_ACTIVITY_ID,
      kind: 'expired',
      line1: m.expired,
      line2: m.expiredLine2,
      action: {
        label: again,
        run: () => {
          holdAgain();
        },
      },
    });
    return () => {
      dismiss(EXPIRED_ACTIVITY_ID);
    };
  }, [expired, m, again, push, dismiss]);
}
