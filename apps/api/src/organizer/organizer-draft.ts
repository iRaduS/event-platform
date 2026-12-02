import { z } from 'zod';
import { slugify } from '../common/slug.js';
import type { GroupFit } from '../database/schema/index.js';
import { mlTagSchema } from '../ml/ml-item.js';

/** The dataset's fee: about 17.5% of the ticket price on every seeded tier. */
const FEE_RATE = 0.175;
const MAX_TAGS = 8;

const share = z.number().describe('0 to 1');

/** What a generator writes. Loose on purpose: `checkDraft` bounds every value afterwards. */
export const organizerDraftSchema = z.object({
  description: z
    .string()
    .describe('2 or 3 sentences for the event page, in the requested language; no artist names'),
  tags: z
    .array(z.string())
    .describe('3 to 8 lowercase slugs: a genre, an energy (chill, dans, mosh) and vibe words'),
  energy: z.number().describe('1 calm to 5 mosh pit'),
  groupFit: z.object({ solo: share, cuplu: share, prieteni: share, familie: share }),
  voice: z.string().describe('The brand tone of voice in a few words, in the requested language'),
  days: z.number().describe('Length in days, 1 to 4'),
  tiers: z
    .array(
      z.object({
        name: z.string(),
        priceEur: z.number().describe('Ticket price before fees, whole euros'),
        capacity: z.number(),
        rationale: z.string().describe('One sentence: why this tier and this price'),
      }),
    )
    .describe('Exactly 3 tiers, cheapest first'),
});

export type OrganizerDraft = z.infer<typeof organizerDraftSchema>;

export interface DraftTier {
  name: string;
  priceCents: number;
  feeCents: number;
  capacity: number;
  rationale: string;
}

export interface CheckedDraft {
  description: string;
  tags: string[];
  energy: number;
  groupFit: GroupFit;
  voice: string;
  days: number;
  tiers: DraftTier[];
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, Number.isFinite(value) ? value : low));

/**
 * Control characters and bidi overrides, as the request contract refuses them in the brief, and
 * angle brackets, which could close the tags around the catalog in Nova's prompt.
 */
const UNSAFE = /[\p{Cc}\u202A-\u202E\u2066-\u2069<>]+/gu;

/** Generated text is shown on public pages and later read back into Nova's prompt. */
const text = (value: string, max: number, fallback: string) => {
  const cleaned = value.replace(UNSAFE, ' ').trim();
  return cleaned.length > 0 && cleaned.length <= max ? cleaned : fallback;
};

export function draftTier(name: string, priceEur: number, capacity: number, rationale: string) {
  const priceCents = Math.round(clamp(priceEur, 5, 1000)) * 100;
  return {
    name,
    priceCents,
    feeCents: Math.round(priceCents * FEE_RATE),
    capacity: Math.round(clamp(capacity, 50, 50_000)),
    rationale,
  };
}

/** Bounds a generated draft; anything unusable falls back to the template's value. */
export function checkDraft(draft: OrganizerDraft, fallback: CheckedDraft): CheckedDraft {
  const isTag = (tag: string) => mlTagSchema.safeParse(tag).success;
  const tags = [...new Set(draft.tags.map((tag) => slugify(tag)).filter(isTag))];
  const tiers = draft.tiers
    .map((tier) =>
      draftTier(
        text(tier.name, 60, ''),
        tier.priceEur,
        tier.capacity,
        text(tier.rationale, 300, ''),
      ),
    )
    .filter((tier) => tier.name !== '' && tier.rationale !== '')
    .sort((a, b) => a.priceCents - b.priceCents);
  const fit = draft.groupFit;
  return {
    description: text(draft.description, 1000, fallback.description),
    tags: tags.length > 0 ? tags.slice(0, MAX_TAGS) : fallback.tags,
    energy: Math.round(clamp(draft.energy, 1, 5)),
    groupFit: {
      solo: clamp(fit.solo, 0, 1),
      cuplu: clamp(fit.cuplu, 0, 1),
      prieteni: clamp(fit.prieteni, 0, 1),
      familie: clamp(fit.familie, 0, 1),
    },
    voice: text(draft.voice, 120, fallback.voice),
    days: Math.round(clamp(draft.days, 1, 4)),
    tiers: tiers.length === 3 ? tiers : fallback.tiers,
  };
}
