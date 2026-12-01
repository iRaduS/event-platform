import type { Locale } from './common.js';

export const NOVA_DEMO_PROMPT_IDS = ['group_budget', 'price_for_four', 'weather'] as const;

export type NovaDemoPromptId = (typeof NOVA_DEMO_PROMPT_IDS)[number];

/**
 * The questions offered as chips in Nova's tab. The scripted demo traces answer exactly these, so
 * the demo works without a key; any other question goes to the provider or the intent classifier.
 */
export const NOVA_DEMO_PROMPTS: Record<NovaDemoPromptId, Record<Locale, string>> = {
  group_budget: {
    ro: 'Vin cu 3 prieteni, avem 150 de euro de persoană',
    en: "I'm coming with 3 friends, we have 150 euros each",
  },
  price_for_four: {
    ro: 'Cât e cu tot cu taxe pentru 4?',
    en: 'How much is it for 4, fees included?',
  },
  weather: {
    ro: 'Ce vreme prindem la Galaxia?',
    en: 'What weather will we get at Galaxia?',
  },
};
