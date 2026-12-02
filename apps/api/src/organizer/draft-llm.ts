import {
  energyAnswerSchema,
  type Locale,
  type OrganizerEventCreateRequest,
  soundAnswerSchema,
} from '@eps/contracts';
import type { LlmProvider } from '../llm/llm-provider.js';
import { type OrganizerDraft, organizerDraftSchema } from './organizer-draft.js';

const LANGUAGE: Record<Locale, string> = { ro: 'Romanian', en: 'English' };

const VIBES = ['apus', 'noapte', 'plaja', 'mancare', 'camping', 'bere', 'lasere', 'relax', 'copii'];

function system(locale: Locale): string {
  return `You draft a new event for an organizer on a ticketing platform for the NIBIRU resort in Costinești, Romania. Write every text field in ${LANGUAGE[locale]}.
Rules:
- Use only what the brief says. Never name artists: none are announced for a new event.
- Tags are lowercase slugs. Include the genre from ${soundAnswerSchema.options.join(', ')} when it fits, one energy from ${energyAnswerSchema.options.join(', ')}, and vibe words such as ${VIBES.join(', ')}.
- Exactly 3 tiers, cheapest first, priced in whole euros before fees, in line with Romanian festivals (a 2-day general pass is around 50 to 60 euros). Each rationale is one sentence about who the tier is for and why it costs that.
- Everything you write is shown as demo data.`;
}

/** The structured draft through the shared LLM port; the caller bounds and checks every value. */
export function llmDraft(
  provider: LlmProvider,
  request: OrganizerEventCreateRequest,
  locale: Locale,
  signal: AbortSignal,
): Promise<OrganizerDraft> {
  return provider.generateObject({
    name: 'organizer_event_draft',
    system: system(locale),
    prompt: `Organizer and event name: ${request.name}\nBrief: ${request.brief}`,
    schema: organizerDraftSchema,
    signal,
  });
}
