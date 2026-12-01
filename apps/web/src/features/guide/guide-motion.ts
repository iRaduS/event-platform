import { cn } from '@/lib/utils';

export type GuideState = 'idle' | 'listening' | 'thinking' | 'pointing' | 'celebrating';

export const GUIDE_STATES: readonly GuideState[] = [
  'idle',
  'listening',
  'thinking',
  'pointing',
  'celebrating',
];

/** Keyframes live in themes.css; reduced motion and `still` freeze them. */
export function animation(still: boolean, value: string): string {
  return cn(!still && value, 'motion-reduce:animate-none');
}
