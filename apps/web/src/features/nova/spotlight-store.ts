import { create } from 'zustand';
import type { ScreenHalf } from './spotlight-geometry';

export interface Spotlight {
  targetId: string;
  text: string;
  element: HTMLElement;
}

interface SpotlightState {
  current: Spotlight | null;
  /** Where the bubble is drawn, so Nova's toasts open in the other half of the screen. */
  bubbleHalf: ScreenHalf | null;
  show: (spotlight: Spotlight) => void;
  setBubbleHalf: (half: ScreenHalf | null) => void;
  clear: () => void;
}

/** What Nova is pointing at right now; the layer draws it, the executor sets it. */
export const useSpotlightStore = create<SpotlightState>()((set) => ({
  current: null,
  bubbleHalf: null,
  show: (current) => {
    set({ current });
  },
  setBubbleHalf: (bubbleHalf) => {
    set({ bubbleHalf });
  },
  clear: () => {
    set({ current: null, bubbleHalf: null });
  },
}));
