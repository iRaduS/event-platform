import { z } from 'zod';
import { idSchema } from './common.js';

/**
 * The words Nova uses to point at the interface. `spotlight(targetId)` takes a target id,
 * `scroll_to(sectionId)` a section id; the scripted traces and the LLM tool descriptions use
 * exactly these, and the web puts the matching hooks on its elements.
 */

/** Page sections `scroll_to` can reach. On the page each is the element's `id`. */
export const AGENT_SECTION_IDS = ['tiers', 'price-ladder', 'weather-plan'] as const;

export const agentSectionIdSchema = z.enum(AGENT_SECTION_IDS);

/** Fixed spotlight targets: the event page's sections, plus the cart bar. */
export const AGENT_STATIC_TARGETS = {
  tiers: 'tiers',
  priceLadder: 'price-ladder',
  weatherPlan: 'weather-plan',
  cart: 'cart',
} as const;

/** The attribute that carries a target id on the page: `data-nova-target="tiers"`. */
export const AGENT_TARGET_ATTRIBUTE = 'data-nova-target';

/** An event's card in "Universul tău", e.g. `event-card:galaxia-2027`. */
export function eventCardTarget(eventId: string): string {
  return `event-card:${eventId}`;
}

/** One tier row on the event page, e.g. `tier:galaxia-2027-acces-general`. */
export function tierTarget(tierId: string): string {
  return `tier:${tierId}`;
}

const staticTargetIds: readonly string[] = Object.values(AGENT_STATIC_TARGETS);

/** Accepts the fixed targets and the `event-card:` and `tier:` families. */
export const agentTargetIdSchema = z.string().refine((value) => {
  if (staticTargetIds.includes(value)) return true;
  const [family, id, ...rest] = value.split(':');
  const known = family === 'event-card' || family === 'tier';
  return known && rest.length === 0 && idSchema.safeParse(id).success;
}, 'Unknown spotlight target');

export type AgentSectionId = z.infer<typeof agentSectionIdSchema>;
export type AgentStaticTarget = (typeof AGENT_STATIC_TARGETS)[keyof typeof AGENT_STATIC_TARGETS];
