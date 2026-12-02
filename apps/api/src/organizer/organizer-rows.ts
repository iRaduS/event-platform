import { type CatalogEvent, eventSchema, type Theme } from '@eps/contracts';
import { z } from 'zod';
import { toCatalogEvent } from '../catalog/event.mapper.js';
import { slugify } from '../common/slug.js';
import type { GroupFit } from '../database/schema/index.js';
import { ML_MAX_TAGS, type MlItem, mlTagSchema } from '../ml/ml-item.js';
import type { CheckedDraft } from './organizer-draft.js';
import type { NewOrganizerEvent } from './organizer.repository.js';

export interface OrganizerEventPlan {
  organizerId: string;
  eventId: string;
  name: string;
  theme: Theme;
  draft: CheckedDraft;
  slot: { first: string; last: string };
}

/** Readable, unique tier ids from the tier names, e.g. `rock-2027-1a2b-vip`. */
export function tierIds(eventId: string, draft: CheckedDraft): string[] {
  const used = new Set<string>();
  return draft.tiers.map((tier, i) => {
    let id = `${eventId}-${slugify(tier.name, 30) || `t${String(i + 1)}`}`;
    if (used.has(id)) id = `${id}-${String(i + 1)}`;
    used.add(id);
    return id;
  });
}

/** The rows for a new organizer: its theme, one demo event in the Arena, and the tiers. */
export function organizerRows(plan: OrganizerEventPlan, ids: readonly string[]): NewOrganizerEvent {
  const { organizerId, eventId, name, theme, draft, slot } = plan;
  return {
    organizer: { id: organizerId, name, theme },
    event: {
      id: eventId,
      organizerId,
      theme: null,
      name,
      kind: 'festival',
      zone: 'arena',
      // The season lies within Romanian summer time (UTC+3).
      startsAt: new Date(`${slot.first}T18:00:00+03:00`),
      endsAt: new Date(`${slot.last}T23:59:00+03:00`),
      tags: draft.tags,
      minAge: null,
      description: draft.description,
      demo: true,
      brand: organizerId,
      energy: draft.energy,
      artists: [],
      groupFit: draft.groupFit,
      daytime: 'night',
    },
    tiers: draft.tiers.map((tier, i) => ({
      id: ids[i] ?? `${eventId}-t${String(i + 1)}`,
      eventId,
      organizerId,
      name: tier.name,
      priceCents: tier.priceCents,
      feeCents: tier.feeCents,
      capacity: tier.capacity,
      available: tier.capacity,
      priceRisesAt: null,
      nextPriceCents: null,
      demo: true,
      drop: false,
    })),
  };
}

const mlTagsSchema = z.array(mlTagSchema).min(1).max(ML_MAX_TAGS);

/**
 * The event exactly as GET /api/events will serve it, checked against the contract (ids, tier
 * ids) and ml's tag rule before anything is stored: a row that breaks them never reaches the catalog.
 */
export function servableEvent({ organizer, event, tiers }: NewOrganizerEvent): CatalogEvent {
  mlTagsSchema.parse(event.tags);
  const row = { ...event, tiers, organizer: { theme: organizer.theme } };
  return eventSchema.parse(toCatalogEvent(row, organizer.theme));
}

export function toMlItem(event: CatalogEvent, groupFit: GroupFit): MlItem {
  return {
    id: event.id,
    name: event.name,
    description: event.description,
    tags: event.tags,
    energy: event.energy,
    groupFit,
    priceTotalCents: Math.min(...event.tiers.map((tier) => tier.totalCents)),
    start: event.startsAt,
    end: event.endsAt,
  };
}
