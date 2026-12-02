import type { CatalogEvent, RecoItem, RecoReason, RecoRequest } from '@eps/contracts';
import generatedEvents from '@data/generated/events.json';
import { cheapestTier } from '@/features/catalog/event-format';
import { MOCK_EVENTS } from '../fixtures/catalog';
import { REASON_TEXT, SOUND_NAMES } from './reasons';

const ENERGY_TARGET = { chill: 1.5, dans: 4, mosh: 5 } as const;
const facts = new Map(generatedEvents.map((e) => [e.id, e]));
/** Events made in Organizer Studio carry no group fit; they rank on sound, energy and budget. */
const UNKNOWN_GROUP_FIT = 0.6;

/**
 * A stand-in for the ML ranking, shaped like the dataset's hidden utility
 * (DATASET_CARD.md): sound match, group fit, budget fit, energy gap, likes.
 * The real model replaces it after merge; this only has to rank plausibly.
 */
function scoreEvent(event: CatalogEvent, request: RecoRequest): Omit<RecoItem, 'eventId'> {
  const fact = facts.get(event.id);
  const text = REASON_TEXT[request.locale];
  const { energy, group, sound } = request.answers;
  const reasons: RecoReason[] = [];

  const matched = sound.filter((s) => event.tags.includes(s));
  const soundMatch = sound.length ? matched.length / sound.length : 0;
  if (matched.length) {
    reasons.push({
      code: 'sound_match',
      label: text.sound(matched.map((s) => SOUND_NAMES[s]).join(', ')),
    });
  }
  const groupFit = group ? (fact?.group_fit[group] ?? UNKNOWN_GROUP_FIT) : 0.5;
  if (group && groupFit >= 0.8) reasons.push({ code: 'group_fit', label: text.group[group] });
  const energyGap = energy ? Math.abs(event.energy - ENERGY_TARGET[energy]) / 4 : 0.25;
  if (energy && energyGap <= 0.15)
    reasons.push({ code: 'energy_match', label: text.energy[energy] });

  const entry = cheapestTier(event);
  const overBudget =
    request.budgetEur && entry
      ? Math.max(0, entry.totalCents / 100 - request.budgetEur) / request.budgetEur
      : 0;
  const budgetFit = Math.max(0, 1 - 2 * overBudget);
  if (request.budgetEur && budgetFit === 1)
    reasons.push({ code: 'budget_fit', label: text.budget });

  const liked = request.liked.includes(event.id);
  if (liked) reasons.push({ code: 'similar_to_liked', label: text.liked(event.name) });

  const popularity = event.kind === 'festival' ? 0.2 : 0;
  if (!reasons.length) reasons.push({ code: 'popular', label: text.popular });

  const utility =
    1.6 * soundMatch +
    groupFit +
    0.8 * budgetFit -
    1.2 * energyGap +
    (liked ? 0.6 : 0) +
    popularity;
  return { score: 1 / (1 + Math.exp(-(utility - 1.5))), reasons };
}

export function recommend(request: RecoRequest): RecoItem[] {
  return MOCK_EVENTS.filter((e) => !request.disliked.includes(e.id))
    .map((e) => ({ eventId: e.id, ...scoreEvent(e, request) }))
    .toSorted((a, b) => b.score - a.score)
    .slice(0, request.k);
}
