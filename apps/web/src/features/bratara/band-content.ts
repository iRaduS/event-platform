import {
  ListOrdered,
  type LucideIcon,
  Sparkle,
  Stamp,
  TriangleExclamationPoint,
  WifiOff,
} from 'lucide-react';
import type { GuideState } from '@/features/guide/guide-motion';
import type { ActivityAction, ActivityKind } from './activity';

/** What the band renders for one activity, already resolved to text. */
export interface BandContent {
  kind: ActivityKind;
  line1: string;
  line2?: string;
  icon?: LucideIcon;
  action?: ActivityAction;
  avatarState: GuideState;
  avatarAway: boolean;
  /** Hold ring, from 1 (full) to 0 (expired). */
  progress?: number;
  /** Under two minutes left: the ring and icon switch to the alert colour. */
  urgent?: boolean;
}

/** Timer kinds show the ring instead of an icon. */
export const DEFAULT_ICONS: Partial<Record<ActivityKind, LucideIcon>> = {
  queue: ListOrdered,
  nova: Sparkle,
  offline: WifiOff,
  alert: TriangleExclamationPoint,
  reward: Stamp,
};

export function isAlertish(content: BandContent): boolean {
  return content.kind === 'alert' || content.kind === 'expired' || content.urgent === true;
}

const MAX_CLASP_CHARS = 7;

/** "NIBIRU" fits the clasp; longer names fall back to their initials ("Beach, Please!" → "BP"). */
export function claspLabel(brand: string): string {
  const upper = brand.toUpperCase();
  if (upper.length <= MAX_CLASP_CHARS) return upper;
  return upper
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((word) => word[0])
    .join('');
}
