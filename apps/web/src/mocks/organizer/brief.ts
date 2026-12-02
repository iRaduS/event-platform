/** What the template generator reads from a brief: genre tags, length, month and size. */
export interface BriefFacts {
  tags: string[];
  energy: number;
  days: number;
  /** 1-based month in the 2027 season. */
  month: number;
  capacity: number;
  camping: boolean;
}

const GENRES: readonly { words: readonly string[]; tags: readonly string[]; energy: number }[] = [
  { words: ['rock', 'metal', 'punk'], tags: ['rock', 'mosh'], energy: 4 },
  { words: ['hip-hop', 'hip hop', 'rap', 'trap'], tags: ['hip-hop', 'trap'], energy: 5 },
  {
    words: ['techno', 'house', 'electronic', 'electronica', 'edm'],
    tags: ['electronic', 'techno', 'dance'],
    energy: 4,
  },
  { words: ['latino', 'reggaeton', 'salsa'], tags: ['latino', 'dans'], energy: 4 },
  { words: ['jazz', 'blues', 'acustic', 'acoustic'], tags: ['chill', 'relax'], energy: 2 },
  { words: ['anii 90', '90s', 'retro'], tags: ['anii-90', 'retro'], energy: 3 },
];

const EXTRAS: readonly { words: readonly string[]; tag: string }[] = [
  { words: ['plaja', 'beach'], tag: 'plaja' },
  { words: ['familie', 'family', 'copii', 'kids'], tag: 'copii' },
  { words: ['camping', 'cort', 'tent'], tag: 'camping' },
];

const MONTHS: readonly { words: readonly string[]; month: number }[] = [
  { words: ['iunie', 'june'], month: 6 },
  { words: ['iulie', 'july'], month: 7 },
  { words: ['august'], month: 8 },
  { words: ['septembrie', 'september'], month: 9 },
];

const has = (text: string, words: readonly string[]) => words.some((w) => text.includes(w));

/** Lower case, no diacritics, so "plajă" and "Plaja" read the same. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function readBrief(brief: string): BriefFacts {
  const text = normalize(brief);
  const genre = GENRES.find((g) => has(text, g.words));
  const extras = EXTRAS.filter((e) => has(text, e.words)).map((e) => e.tag);
  const days = Number(/(\d+)\s*(?:zile|days)/.exec(text)?.[1] ?? 1);
  const places = /(\d{1,3}(?:[.,\s]\d{3})*|\d+)\s*(?:de\s+)?(?:locuri|places|people|oameni)/.exec(
    text,
  );
  const capacity = places?.[1] ? Number(places[1].replace(/[.,\s]/g, '')) : 1500;
  return {
    tags: [...(genre?.tags ?? ['pop']), ...extras],
    energy: genre?.energy ?? 3,
    days: Math.min(Math.max(days, 1), 7),
    month: MONTHS.find((m) => has(text, m.words))?.month ?? 8,
    capacity: Math.min(Math.max(capacity, 100), 50_000),
    camping: extras.includes('camping'),
  };
}
