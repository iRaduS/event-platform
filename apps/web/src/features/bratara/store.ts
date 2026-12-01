import { create } from 'zustand';
import { ACTIVITY_PRIORITY, type Activity, type BrataraTab } from './activity';

export type BrataraMode = 'full' | 'timer-only';

interface BrataraState {
  /** In push order; the visible one is chosen by priority, then by age. */
  activities: Activity[];
  mode: BrataraMode;
  expanded: boolean;
  tab: BrataraTab;
  cartCount: number;
  lastAutoExpandAt: number;
  push: (activity: Activity) => void;
  dismiss: (id: string) => void;
  clear: () => void;
  open: (tab?: BrataraTab) => void;
  close: () => void;
  toggle: () => void;
  setTab: (tab: BrataraTab) => void;
  setMode: (mode: BrataraMode) => void;
  setCartCount: (count: number) => void;
  markAutoExpanded: (at: number) => void;
}

export const useBrataraStore = create<BrataraState>()((set) => ({
  activities: [],
  mode: 'full',
  expanded: false,
  tab: 'nova',
  cartCount: 0,
  lastAutoExpandAt: Number.NEGATIVE_INFINITY,
  push: (activity) => {
    set((s) => {
      const index = s.activities.findIndex((a) => a.id === activity.id);
      if (index === -1) return { activities: [...s.activities, activity] };
      return { activities: s.activities.with(index, activity) };
    });
  },
  dismiss: (id) => {
    set((s) => ({ activities: s.activities.filter((a) => a.id !== id) }));
  },
  clear: () => {
    set({ activities: [] });
  },
  open: (tab) => {
    set((s) => ({ expanded: true, tab: tab ?? s.tab }));
  },
  close: () => {
    set({ expanded: false });
  },
  toggle: () => {
    set((s) => ({ expanded: !s.expanded }));
  },
  setTab: (tab) => {
    set({ tab });
  },
  setMode: (mode) => {
    set({ mode });
  },
  setCartCount: (cartCount) => {
    set({ cartCount });
  },
  markAutoExpanded: (lastAutoExpandAt) => {
    set({ lastAutoExpandAt });
  },
}));

const TIMER_KINDS = new Set<Activity['kind']>(['hold', 'expired']);

/** One activity at a time: the highest priority, oldest first within a priority. */
export function selectCurrentActivity(state: BrataraState): Activity | undefined {
  let current: Activity | undefined;
  for (const activity of state.activities) {
    if (state.mode === 'timer-only' && !TIMER_KINDS.has(activity.kind)) continue;
    if (!current || ACTIVITY_PRIORITY[activity.kind] < ACTIVITY_PRIORITY[current.kind]) {
      current = activity;
    }
  }
  return current;
}
