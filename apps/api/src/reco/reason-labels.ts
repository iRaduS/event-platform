import type { GroupAnswer, Locale } from '@eps/contracts';

interface ReasonLabels {
  sound: (genres: string) => string;
  group: Record<GroupAnswer, string>;
  energy: string;
  budget: string;
}

/** Reason labels of the API's fallback ranking, in the request's locale. */
export const REASON_LABELS: Record<Locale, ReasonLabels> = {
  ro: {
    sound: (genres) => `Ai ales ${genres}`,
    group: {
      solo: 'Merge și dacă vii singur',
      cuplu: 'Bun pentru cupluri',
      prieteni: 'Bun pentru gașcă',
      familie: 'Bun pentru familie',
    },
    energy: 'Are energia pe care o cauți',
    budget: 'Încape în bugetul tău',
  },
  en: {
    sound: (genres) => `You picked ${genres}`,
    group: {
      solo: 'Works if you come alone',
      cuplu: 'Good for couples',
      prieteni: 'Good for a group of friends',
      familie: 'Good for families',
    },
    energy: 'Has the energy you are after',
    budget: 'Fits your budget',
  },
};
