import type {
  EnergyAnswer,
  Locale,
  Profile,
  RecoItem,
  RecoReason,
  RecoReasonCode,
} from '@eps/contracts';
import type { GroupFit } from '../database/schema/index.js';
import { REASON_LABELS } from './reason-labels.js';

export interface Candidate {
  id: string;
  tags: string[];
  energy: number;
  groupFit: GroupFit;
  /** Cheapest tier total, or null for an event without tiers. */
  entryCents: number | null;
}

type FallbackReasonCode = Extract<
  RecoReasonCode,
  'sound_match' | 'group_fit' | 'energy_match' | 'budget_fit'
>;

interface Signal {
  code: FallbackReasonCode;
  /** In [0, 1]. */
  value: number;
  label: string;
}

// The observable part of the dataset's hidden utility (DATASET_CARD.md), so the fallback
// ranks like the simulated visitors chose, minus what only the model can learn.
const WEIGHTS: Record<FallbackReasonCode, number> = {
  sound_match: 1.6,
  group_fit: 1.0,
  energy_match: 1.2,
  budget_fit: 0.8,
};
const ENERGY_TARGET: Record<EnergyAnswer, number> = { chill: 1.5, dans: 4.0, mosh: 5.0 };
/** A signal becomes a visible reason only when it clearly holds. */
const REASON_MIN: Record<FallbackReasonCode, number> = {
  sound_match: 0.01,
  group_fit: 0.7,
  energy_match: 0.75,
  budget_fit: 1,
};
const MAX_REASONS = 3;

/** 1 within budget, falling to 0 at 50% over it. */
function budgetFit(entryCents: number, budgetCents: number): number {
  if (entryCents <= budgetCents) return 1;
  if (budgetCents === 0) return 0;
  return Math.max(0, 1 - (entryCents - budgetCents) / (0.5 * budgetCents));
}

function signalsFor(profile: Profile, event: Candidate, locale: Locale): Signal[] {
  const labels = REASON_LABELS[locale];
  const { sound, group, energy } = profile.answers;
  const signals: Signal[] = [];
  if (sound.length > 0) {
    const matched = sound.filter((genre) => event.tags.includes(genre));
    const value = matched.length / sound.length;
    signals.push({ code: 'sound_match', value, label: labels.sound(matched.join(', ')) });
  }
  if (group !== undefined) {
    signals.push({ code: 'group_fit', value: event.groupFit[group], label: labels.group[group] });
  }
  if (energy !== undefined) {
    const value = 1 - Math.abs(event.energy - ENERGY_TARGET[energy]) / 4;
    signals.push({ code: 'energy_match', value, label: labels.energy });
  }
  if (profile.budgetEur !== undefined && event.entryCents !== null) {
    const value = budgetFit(event.entryCents, profile.budgetEur * 100);
    signals.push({ code: 'budget_fit', value, label: labels.budget });
  }
  return signals;
}

/** Weighted mean of the signals the visitor gave us, with the strongest ones as reasons. */
export function scoreCandidate(profile: Profile, event: Candidate, locale: Locale): RecoItem {
  const signals = signalsFor(profile, event, locale);
  const weightOf = (signal: Signal) => WEIGHTS[signal.code];
  const totalWeight = signals.reduce((sum, signal) => sum + weightOf(signal), 0);
  const weighted = (signal: Signal) => weightOf(signal) * signal.value;
  const score =
    totalWeight === 0 ? 0 : signals.reduce((sum, s) => sum + weighted(s), 0) / totalWeight;
  const reasons: RecoReason[] = signals
    .filter((signal) => signal.value >= REASON_MIN[signal.code])
    .sort((a, b) => weighted(b) - weighted(a))
    .slice(0, MAX_REASONS)
    .map(({ code, label }) => ({ code, label }));
  return { eventId: event.id, score, reasons };
}
