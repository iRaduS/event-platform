import type { EnergyAnswer, GroupAnswer, Profile, SoundAnswer } from '@eps/contracts';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';

interface ProfileState extends Profile {
  setEnergy: (energy: EnergyAnswer) => void;
  setGroup: (group: GroupAnswer) => void;
  toggleSound: (sound: SoundAnswer) => void;
  like: (eventId: string) => void;
  dislike: (eventId: string) => void;
  /** A fresh start when the visitor begins the quiz again. */
  reset: () => void;
}

const EMPTY: Profile = { answers: { sound: [] }, liked: [], disliked: [] };

function withItem(list: string[], item: string): string[] {
  return list.includes(item) ? list : [...list, item];
}

/** The visitor's vibe, kept for this tab and sent with POST /profile and /reco. */
export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      ...EMPTY,
      setEnergy: (energy) => {
        set((s) => ({ answers: { ...s.answers, energy } }));
      },
      setGroup: (group) => {
        set((s) => ({ answers: { ...s.answers, group } }));
      },
      toggleSound: (sound) => {
        set((s) => {
          const current = s.answers.sound;
          const next = current.includes(sound)
            ? current.filter((x) => x !== sound)
            : [...current, sound];
          return { answers: { ...s.answers, sound: next } };
        });
      },
      like: (eventId) => {
        set((s) => ({ liked: withItem(s.liked, eventId) }));
      },
      dislike: (eventId) => {
        set((s) => ({
          disliked: withItem(s.disliked, eventId),
          liked: s.liked.filter((id) => id !== eventId),
        }));
      },
      reset: () => {
        set(EMPTY);
      },
    }),
    {
      name: 'eps-profile',
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ answers, liked, disliked }) => ({ answers, liked, disliked }),
    },
  ),
);

function selectProfile({ answers, liked, disliked }: ProfileState): Profile {
  return { answers, liked, disliked };
}

/** The profile as the API takes it, without the store's actions; stable between renders. */
export function useProfile(): Profile {
  return useProfileStore(useShallow(selectProfile));
}
