import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface A11yState {
  /** "Mod accesibil": for now, the Brățara's announcements are also spoken aloud. */
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

/** Remembered per viewer, in this browser. */
export const useA11yStore = create<A11yState>()(
  persist(
    (set) => ({
      enabled: false,
      setEnabled: (enabled) => {
        set({ enabled });
      },
    }),
    { name: 'eps-a11y', storage: createJSONStorage(() => localStorage) },
  ),
);
