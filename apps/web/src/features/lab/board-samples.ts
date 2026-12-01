import { Check, Mic, Sun, Triangle } from 'lucide-react';
import type { BandContent } from '@/features/bratara/band-content';
import type { labMessages } from './messages';

type Samples = (typeof labMessages)['ro']['samples'];

const noop = () => undefined;

/** One row per state of the design board (Bratara Board.dc.html), idle first. */
export function boardSamples(s: Samples, holdLine1: string): (BandContent | undefined)[] {
  const base = { avatarState: 'idle', avatarAway: false } as const;
  return [
    undefined,
    {
      ...base,
      kind: 'hold',
      line1: holdLine1,
      line2: s.holdLine2,
      progress: 0.62,
      action: { label: s.holdAction, run: noop },
    },
    {
      ...base,
      kind: 'expired',
      line1: s.expired,
      line2: s.expiredLine2,
      progress: 0,
      action: { label: s.expiredAction, run: noop },
    },
    { ...base, kind: 'queue', line1: s.queue, line2: s.queueLine2 },
    {
      ...base,
      kind: 'nova',
      icon: Mic,
      line1: s.listening,
      line2: s.listeningLine2,
      avatarState: 'listening',
    },
    {
      ...base,
      kind: 'nova',
      line1: s.steps[0] ?? '',
      line2: s.stepOf(1, 3),
      avatarState: 'thinking',
    },
    {
      ...base,
      kind: 'nova',
      line1: s.pointing,
      line2: s.pointingLine2,
      avatarState: 'pointing',
      avatarAway: true,
    },
    {
      ...base,
      kind: 'nova',
      icon: Check,
      line1: s.done,
      line2: s.doneLine2,
      avatarState: 'celebrating',
    },
    {
      ...base,
      kind: 'alert',
      icon: Sun,
      line1: s.alert,
      line2: s.alertLine2,
      action: { label: s.alertAction, run: noop },
    },
    { ...base, kind: 'offline', line1: s.offline, line2: s.offlineLine2 },
    { ...base, kind: 'reward', line1: s.reward, line2: s.rewardLine2, avatarState: 'celebrating' },
    {
      ...base,
      kind: 'reward',
      icon: Triangle,
      line1: s.level,
      line2: s.levelLine2,
      avatarState: 'celebrating',
    },
  ];
}
