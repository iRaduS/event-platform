import { HOLD_EXTENSION_MINUTES, HOLD_MINUTES } from '@eps/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { useBrataraStore } from '@/features/bratara/store';
import { useMessages } from '@/features/i18n/use-messages';
import { PASSPORT_QUERY_KEY } from '@/features/passport/use-passport';
import { useHoldStore } from './hold-store';
import { checkoutMessages } from './messages';

const MINUTE_MS = 60_000;
export const HOLD_ACTIVITY_ID = 'hold';

/**
 * Mirrors the active hold in the Brățara (the timer comes from the server's `expiresAt`),
 * expires it on time on any screen, and refreshes stock and stamps when a new hold lands.
 */
export function useHoldBand(): void {
  const m = useMessages(checkoutMessages).band;
  const hold = useHoldStore((s) => s.hold);
  const clockOffsetMs = useHoldStore((s) => s.clockOffsetMs);
  const extend = useHoldStore((s) => s.extend);
  const expire = useHoldStore((s) => s.expire);
  const push = useBrataraStore((s) => s.push);
  const dismiss = useBrataraStore((s) => s.dismiss);
  const queryClient = useQueryClient();
  const holdId = hold?.holdId;

  useEffect(() => {
    if (!holdId) return;
    void queryClient.invalidateQueries({ queryKey: PASSPORT_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: ['events'] });
  }, [holdId, queryClient]);

  useEffect(() => {
    if (!hold) {
      dismiss(HOLD_ACTIVITY_ID);
      return;
    }
    const minutes = HOLD_MINUTES + (hold.extended ? HOLD_EXTENSION_MINUTES : 0);
    const askForMore = async () => {
      const outcome = await extend();
      if (outcome === 'extended') toast.success(m.gotMore);
      if (outcome === 'already_extended') toast(m.alreadyExtended);
    };
    push({
      id: HOLD_ACTIVITY_ID,
      kind: 'hold',
      expiresAt: hold.expiresAt,
      durationMs: minutes * MINUTE_MS,
      line2: hold.extended ? m.extended : m.held,
      announce: hold.extended ? m.gotMore : m.start,
      action: hold.extended
        ? undefined
        : {
            label: m.more,
            run: () => {
              void askForMore();
            },
          },
    });
    // Expires on the server's clock: `expiresAt` against this device's time plus the offset.
    const msLeft = Date.parse(hold.expiresAt) - (Date.now() + clockOffsetMs);
    const timer = setTimeout(expire, Math.max(0, msLeft));
    return () => {
      clearTimeout(timer);
    };
  }, [hold, clockOffsetMs, m, extend, expire, push, dismiss]);
}
