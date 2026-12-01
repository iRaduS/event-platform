import type { EnergyAnswer, GroupAnswer, Locale, SoundAnswer } from '@eps/contracts';

/** Reason labels as the real API would localise them (`locale` in POST /reco). */
export const REASON_TEXT: Record<
  Locale,
  {
    sound: (names: string) => string;
    group: Record<GroupAnswer, string>;
    energy: Record<EnergyAnswer, string>;
    budget: string;
    liked: (event: string) => string;
    popular: string;
  }
> = {
  ro: {
    sound: (names) => `ai ales ${names}`,
    group: {
      solo: 'merge și singur',
      cuplu: 'e bun în doi',
      prieteni: 'vii cu prietenii',
      familie: 'e bun cu familia',
    },
    energy: { chill: 'ritm lejer', dans: 'dansezi toată noaptea', mosh: 'energie de mosh pit' },
    budget: 'intră în buget',
    liked: (event) => `ți-a plăcut un clip ${event}`,
    popular: 'printre cele mai populare',
  },
  en: {
    sound: (names) => `you picked ${names}`,
    group: {
      solo: 'works solo too',
      cuplu: 'great for two',
      prieteni: "you're coming with friends",
      familie: 'good with family',
    },
    energy: { chill: 'easy pace', dans: 'you dance all night', mosh: 'mosh pit energy' },
    budget: 'fits your budget',
    liked: (event) => `you liked a ${event} clip`,
    popular: 'among the most popular',
  },
};

export const SOUND_NAMES: Record<SoundAnswer, string> = {
  'hip-hop': 'Hip-hop',
  latino: 'Latino',
  electronic: 'Electronic',
  rock: 'Rock',
  'k-pop': 'K-pop',
  'anii-90': "Anii '90",
};
