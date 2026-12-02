import {
  type CatalogEvent,
  DEMO_RON_PER_EUR,
  HOLD_MAX_QTY,
  NOVA_DEMO_PROMPT_IDS,
  NOVA_DEMO_PROMPTS,
} from '@eps/contracts';
import { normalizeText } from '../../common/normalize-text.js';
import type { DemoScriptId } from './demo-script.js';

type KeywordRoute = Exclude<DemoScriptId, 'recommend'>;

/** Word prefixes per route, both languages; the first route with the most hits wins. */
const KEYWORDS: Record<KeywordRoute, readonly string[]> = {
  group_budget: [
    'buget',
    'budget',
    'prieten',
    'friend',
    'gasca',
    'grup',
    'group',
    'euro',
    'fiecare',
  ],
  price_for_four: ['pret', 'price', 'cost', 'taxe', 'tax', 'fee', 'lei', 'bilet', 'ticket', 'much'],
  weather: [
    'vreme',
    'weather',
    'meteo',
    'ploua',
    'ploaie',
    'rain',
    'soare',
    'sun',
    'uv',
    'cald',
    'hot',
    'temperatur',
    'vant',
    'wind',
    'prognoz',
    'forecast',
    'frig',
    'cold',
  ],
};

const DEFAULT_GROUP_SIZE = 4;

/** The demo chips match exactly; anything else goes through the keyword classifier. */
export function demoRouteFor(message: string): DemoScriptId {
  const text = normalizeText(message);
  for (const id of NOVA_DEMO_PROMPT_IDS) {
    const prompts = Object.values(NOVA_DEMO_PROMPTS[id]).map(normalizeText);
    if (prompts.includes(text)) return id;
  }
  const words = text.split(' ');
  const hits = (route: KeywordRoute) =>
    words.filter((word) => KEYWORDS[route].some((keyword) => word.startsWith(keyword))).length;
  const scored = (Object.keys(KEYWORDS) as KeywordRoute[]).map(
    (route) => [route, hits(route)] as const,
  );
  const [best, score] = scored.reduce((top, entry) => (entry[1] > top[1] ? entry : top));
  return score > 0 ? best : 'recommend';
}

/** "Vin cu 3 prieteni" is 4 people; "pentru 4" or "4 bilete" is 4. */
export function groupSizeFrom(message: string): number {
  const text = normalizeText(message);
  const friends = /(\d+) (prieten|friend)/.exec(text);
  const people =
    /(?:pentru|for|suntem|we are) (\d+)|(\d+) (?:persoane|oameni|people|bilete|tickets)/.exec(text);
  const size = friends
    ? Number(friends[1]) + 1
    : Number(people?.[1] ?? people?.[2] ?? DEFAULT_GROUP_SIZE);
  return Math.min(Math.max(size, 1), HOLD_MAX_QTY);
}

/** A per-person budget in EUR cents when the message names one in euro or lei. */
export function budgetCentsFrom(message: string): number | undefined {
  const text = normalizeText(message);
  const euro = /(\d+) (?:de )?(?:euro|eur)/.exec(text);
  if (euro) return Number(euro[1]) * 100;
  const lei = /(\d+) (?:de )?(?:lei|ron)/.exec(text);
  return lei ? Math.round((Number(lei[1]) / DEMO_RON_PER_EUR) * 100) : undefined;
}

/** An event the message names, matched on its id without the year, e.g. "rock days". */
export function namedEvent(
  message: string,
  events: readonly CatalogEvent[],
): CatalogEvent | undefined {
  const text = ` ${normalizeText(message)} `;
  return events.find((event) => {
    const stem = normalizeText(event.id.replace(/-\d{4}$/, ''));
    return text.includes(` ${stem} `);
  });
}
