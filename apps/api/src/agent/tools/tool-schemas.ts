import {
  AGENT_STATIC_TARGETS,
  agentSectionIdSchema,
  eventCardTarget,
  eventKindSchema,
  HOLD_MAX_QTY,
  holdQtySchema,
  idSchema,
  tierTarget,
  type UiToolName,
} from '@eps/contracts';
import { z } from 'zod';

/** Tools that run on the server and answer the model with data. */
export const dataToolSchemas = {
  search_events: z.object({
    query: z
      .string()
      .max(100)
      .optional()
      .describe('Words to match in names, descriptions and tags, e.g. "rock" or "plaja"'),
    kind: eventKindSchema.optional().describe('festival or experience'),
    maxTotalRonPerPerson: z
      .number()
      .positive()
      .optional()
      .describe('Budget per person in lei, fees included'),
  }),
  get_prices: z.object({
    eventId: idSchema,
    qty: z
      .int()
      .min(1)
      .max(HOLD_MAX_QTY)
      .optional()
      .describe('Number of tickets, to get the group total'),
  }),
  get_weather: z.object({ eventId: idSchema }),
  recommend: z.object({
    k: z.int().min(1).max(5).optional().describe('How many events, 3 by default'),
  }),
} as const;

export type DataToolName = keyof typeof dataToolSchemas;

const targetVocabulary = [
  `"${AGENT_STATIC_TARGETS.tiers}" (the ticket tiers on an event page)`,
  `"${AGENT_STATIC_TARGETS.priceLadder}" (the price steps on an event page)`,
  `"${AGENT_STATIC_TARGETS.weatherPlan}" (the weather plan on an event page)`,
  `"${AGENT_STATIC_TARGETS.cart}" (the cart bar)`,
  `"${eventCardTarget('<eventId>')}" (an event's card in the "Universul tău" list)`,
  `"${tierTarget('<tierId>')}" (one tier row on an event page)`,
].join(', ');

/** Tools the client runs; the model only learns that the action was shown. */
export const uiToolSchemas = {
  spotlight: z.object({
    targetId: z.string().min(1).describe(`One of: ${targetVocabulary}`),
    text: z.string().min(1).max(140).describe('Short caption next to it, in the answer language'),
  }),
  scroll_to: z.object({ sectionId: agentSectionIdSchema }),
  open_event: z.object({ eventId: idSchema }),
  add_to_cart: z.object({ tierId: idSchema, qty: holdQtySchema }),
  show_weather_plan: z.object({ eventId: idSchema }),
} as const satisfies Record<UiToolName, z.ZodType>;

export const TOOL_DESCRIPTIONS: Record<DataToolName | UiToolName, string> = {
  search_events: 'Search the catalog. Answers events with dates, tags and the entry price.',
  get_prices:
    'Ticket tiers of one event with live availability; totals include fees, in lei at the demo rate.',
  get_weather:
    'Weather for an event: a forecast when it is close, otherwise typical for the period (say so), plus what to bring, when to arrive and alerts.',
  recommend: "Events ranked for this person's quiz profile, with the reasons.",
  spotlight: `Highlight one element of the interface with a caption. Event-page targets need the event open first (open_event). Targets: ${targetVocabulary}.`,
  scroll_to: 'Scroll the open event page to a section: "tiers", "price-ladder" or "weather-plan".',
  open_event: 'Open an event page.',
  add_to_cart:
    'Put tickets of one tier in the cart. This never pays: the person pays with their own click, and payment is simulated.',
  show_weather_plan: 'Open the weather plan of an event on its page.',
};
