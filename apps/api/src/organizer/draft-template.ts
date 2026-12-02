import type { Locale, OrganizerEventCreateRequest, SoundAnswer } from '@eps/contracts';
import { formatRon } from '../common/display-format.js';
import { normalizeText } from '../common/normalize-text.js';
import { briefTiming } from './brief-timing.js';
import { type CheckedDraft, draftTier } from './organizer-draft.js';

/** Word prefixes in the brief → the quiz's sound tags, so the ranker can match them. */
const SOUNDS: Record<SoundAnswer, readonly string[]> = {
  rock: ['rock', 'chitar', 'guitar', 'metal', 'punk', 'grunge'],
  'hip-hop': ['hip', 'rap', 'trap'],
  electronic: ['electronic', 'techno', 'house', 'rave', 'dj', 'edm'],
  latino: ['latino', 'reggaeton', 'salsa', 'bachata'],
  'k-pop': ['kpop', 'k pop'],
  'anii-90': ['90', 'retro', 'nostalgi'],
};

/** Vibe words from the seed vocabulary, in both languages. */
const VIBES: Record<string, readonly string[]> = {
  plaja: ['plaj', 'beach'],
  apus: ['apus', 'sunset'],
  noapte: ['noapte', 'nopt', 'night'],
  bere: ['bere', 'beer'],
  mancare: ['mancare', 'food', 'street food'],
  camping: ['camping', 'cort', 'tent'],
  lasere: ['laser'],
  'foc-de-artificii': ['artificii', 'firework'],
  copii: ['copii', 'kids', 'children'],
  relax: ['relax'],
};

const ENERGIES = [
  { tag: 'mosh', energy: 5, words: ['mosh', 'pogo', 'headbang', 'metal', 'punk'] },
  { tag: 'chill', energy: 2, words: ['chill', 'relax', 'acustic', 'acoustic', 'lounge'] },
  { tag: 'dans', energy: 4, words: ['dans', 'dance', 'party', 'petrecere'] },
] as const;

const COPY: Record<Locale, { tiers: [string, string, string]; days: string; voice: string[] }> = {
  ro: {
    tiers: ['Acces General', 'Acces General Plus', 'VIP'],
    days: 'zile',
    voice: ['calm, cald, primitor', 'prietenos, clar, cu chef de dans', 'direct, energic, scurt'],
  },
  en: {
    tiers: ['General Access', 'General Access Plus', 'VIP'],
    days: 'days',
    voice: ['calm, warm, welcoming', 'friendly, clear, up for dancing', 'direct, energetic, short'],
  },
};

const RATIONALES: Record<Locale, (total: string) => [string, string, string]> = {
  ro: (total) => [
    `Prețul de intrare, ${total} cu taxe, ca gașca să vină întreagă.`,
    'Cu un sfert peste Acces General, pentru cine vrea mai aproape de scenă.',
    'Locuri puține și o zonă separată, pentru cine vrea confort.',
  ],
  en: (total) => [
    `The entry price, ${total} with fees, so the whole group can come.`,
    'A quarter above General Access, for those who want to be closer to the stage.',
    'Few places and a separate area, for those who want comfort.',
  ],
};

const DEFAULT_DAYS = 2;

function has(brief: string, words: readonly string[]): boolean {
  return words.some((word) => brief.includes(word));
}

/** The generator without a provider: keywords from the brief, prices from a simple ladder. */
export function templateDraft(request: OrganizerEventCreateRequest, locale: Locale): CheckedDraft {
  const brief = ` ${normalizeText(request.brief)} `;
  const sounds = Object.entries(SOUNDS).filter(([, words]) => has(brief, words));
  const vibes = Object.entries(VIBES).filter(([, words]) => has(brief, words));
  const mood = ENERGIES.find(({ words }) => has(brief, words));
  const energy = mood?.energy ?? 4;
  const family = has(brief, ['famil', 'copii', 'kids', 'children']);
  const days = briefTiming(request.brief).days ?? DEFAULT_DAYS;
  const copy = COPY[locale];
  const base = 25 + 15 * days;
  const ladder: [number, number][] = [
    [base, 5000],
    [Math.round(base * 1.25), 1200],
    [Math.round(base * 1.8), 300],
  ];
  const tiers = ladder.map(([price, capacity], i) =>
    draftTier(`${copy.tiers[i] ?? 'VIP'} · ${String(days)} ${copy.days}`, price, capacity, ''),
  );
  const [entry] = tiers;
  const rationales = RATIONALES[locale](
    formatRon((entry?.priceCents ?? 0) + (entry?.feeCents ?? 0), locale),
  );
  const tags = [
    ...sounds.map(([tag]) => tag),
    ...(mood ? [mood.tag] : []),
    ...vibes.map(([tag]) => tag),
  ];
  return {
    description: request.brief.trim(),
    // ml needs at least one tag; "dans" matches the default energy.
    tags: tags.length > 0 ? tags.slice(0, 8) : ['dans'],
    energy,
    groupFit: {
      solo: 0.5,
      cuplu: 0.6,
      prieteni: 0.9,
      familie: family ? 0.9 : energy >= 5 ? 0.2 : 0.4,
    },
    voice: copy.voice[energy <= 2 ? 0 : energy >= 5 ? 2 : 1] ?? '',
    days,
    tiers: tiers.map((tier, i) => ({ ...tier, rationale: rationales[i] ?? '' })),
  };
}
