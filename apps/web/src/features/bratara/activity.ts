import type { LucideIcon } from 'lucide-react';
import type { GuideState } from '@/features/guide/guide-motion';

export type ActivityKind = 'hold' | 'expired' | 'queue' | 'nova' | 'offline' | 'alert' | 'reward';

/**
 * CLAUDE.md order: hold timer, waiting room, Nova, alerts, rewards; idle is the absence
 * of any activity. An expired hold sits with the timer; "Nova offline" with the alerts.
 */
export const ACTIVITY_PRIORITY: Record<ActivityKind, number> = {
  hold: 1,
  expired: 1,
  queue: 2,
  nova: 3,
  offline: 4,
  alert: 4,
  reward: 5,
};

export interface ActivityAction {
  label: string;
  run: () => void;
}

interface ActivityFields {
  /** Pushing the same id again replaces the activity in place (e.g. Nova's next step). */
  id: string;
  line2?: string;
  icon?: LucideIcon;
  action?: ActivityAction;
  avatarState?: GuideState;
  /** Nova has left the band to point at something on the page. */
  avatarAway?: boolean;
  /** Dismissed after being on screen this long (rewards: 2.5 s). */
  visibleForMs?: number;
  /** What screen readers hear; defaults to line 1 and line 2. */
  announce?: string;
}

/** The hold timer is computed from the server's `expiresAt`, never from a client clock start. */
export interface HoldActivity extends ActivityFields {
  kind: 'hold';
  expiresAt: string;
  /** Full length of the hold, for the ring: 10 minutes, 15 after the one extension. */
  durationMs: number;
}

export interface MessageActivity extends ActivityFields {
  kind: Exclude<ActivityKind, 'hold'>;
  line1: string;
}

export type Activity = HoldActivity | MessageActivity;

export type BrataraTab = 'nova' | 'passport' | 'ticket';
