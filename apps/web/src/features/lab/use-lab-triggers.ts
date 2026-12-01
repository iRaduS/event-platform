import { HOLD_EXTENSION_MINUTES, HOLD_MINUTES } from '@eps/contracts';
import { Check, Sun } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { requestAutoExpand } from '@/features/bratara/auto-expand';
import type { HoldActivity } from '@/features/bratara/activity';
import { useBrataraStore } from '@/features/bratara/store';
import { useMessages } from '@/features/i18n/use-messages';
import { labMessages } from './messages';

const MINUTE_MS = 60_000;
const NOVA_STEP_MS = 1400;

export type LabActivity = 'hold' | 'queue' | 'nova' | 'alert' | 'reward' | 'idle';

/** Starts each of the six Brățara activities with demo copy. */
export function useLabTriggers(): Record<LabActivity, () => void> {
  const s = useMessages(labMessages).samples;
  const push = useBrataraStore((st) => st.push);
  const dismiss = useBrataraStore((st) => st.dismiss);
  const clear = useBrataraStore((st) => st.clear);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
    };
  }, []);

  const later = (ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms));
  };

  const hold = () => {
    const base: HoldActivity = {
      id: 'lab:hold',
      kind: 'hold',
      expiresAt: new Date(Date.now() + HOLD_MINUTES * MINUTE_MS).toISOString(),
      durationMs: HOLD_MINUTES * MINUTE_MS,
      line2: s.holdLine2,
      announce: s.holdStart,
    };
    const extend = () => {
      const expiresAt = Date.parse(base.expiresAt) + HOLD_EXTENSION_MINUTES * MINUTE_MS;
      push({
        ...base,
        expiresAt: new Date(expiresAt).toISOString(),
        durationMs: (HOLD_MINUTES + HOLD_EXTENSION_MINUTES) * MINUTE_MS,
      });
    };
    push({ ...base, action: { label: s.holdAction, run: extend } });
  };

  const nova = () => {
    s.steps.forEach((step, i) => {
      later(i * NOVA_STEP_MS, () => {
        push({
          id: 'lab:nova',
          kind: 'nova',
          line1: step,
          line2: s.stepOf(i + 1, s.steps.length),
          avatarState: 'thinking',
        });
      });
    });
    later(s.steps.length * NOVA_STEP_MS, () => {
      push({
        id: 'lab:nova',
        kind: 'nova',
        icon: Check,
        line1: s.done,
        line2: s.doneLine2,
        avatarState: 'celebrating',
        visibleForMs: 4000,
      });
      requestAutoExpand('nova');
    });
  };

  return {
    hold,
    queue: () => {
      push({ id: 'lab:queue', kind: 'queue', line1: s.queue, line2: s.queueLine2 });
    },
    nova,
    alert: () => {
      const action = {
        label: s.alertAction,
        run: () => {
          dismiss('lab:alert');
        },
      };
      push({
        id: 'lab:alert',
        kind: 'alert',
        icon: Sun,
        line1: s.alert,
        line2: s.alertLine2,
        action,
        visibleForMs: 7000,
      });
    },
    reward: () => {
      push({
        id: `lab:reward:${Date.now()}`,
        kind: 'reward',
        line1: s.reward,
        line2: s.rewardLine2,
        visibleForMs: 2500,
      });
    },
    idle: () => {
      timers.current.splice(0).forEach(clearTimeout);
      clear();
    },
  };
}
