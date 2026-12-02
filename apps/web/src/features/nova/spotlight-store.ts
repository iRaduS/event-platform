import { create } from 'zustand';

export interface Spotlight {
  targetId: string;
  text: string;
  element: HTMLElement;
}

interface SpotlightState {
  current: Spotlight | null;
  show: (spotlight: Spotlight) => void;
  clear: () => void;
}

/** What Nova is pointing at right now; the layer draws it, the executor sets it. */
export const useSpotlightStore = create<SpotlightState>()((set) => ({
  current: null,
  show: (current) => {
    set({ current });
  },
  clear: () => {
    set({ current: null });
  },
}));
