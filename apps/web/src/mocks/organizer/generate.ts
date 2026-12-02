import {
  type CatalogEvent,
  type Locale,
  type OrganizerEventCreateRequest,
  type OrganizerEventCreateResponse,
  organizerEventCreateResponseSchema,
  type Tier,
} from '@eps/contracts';
import { buildStudioTheme } from '@/features/studio/studio-theme';
import { type BriefFacts, normalize, readBrief } from './brief';
import { TIER_COPY } from './copy';

const FEE_SHARE = 0.08;

/** A URL-safe id from the organizer's name; the name itself is only ever shown as text. */
function slugOf(name: string): string {
  const slug = normalize(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'studio';
}

function tier(id: string, name: string, euros: number, capacity: number): Tier {
  const priceCents = Math.round(euros) * 100;
  const feeCents = Math.round(priceCents * FEE_SHARE);
  return {
    id,
    name,
    priceCents,
    feeCents,
    totalCents: priceCents + feeCents,
    capacity,
    available: capacity,
    priceRisesAt: null,
    nextPriceCents: null,
    demo: true,
    drop: false,
  };
}

function tiersFor(eventId: string, facts: BriefFacts, locale: Locale) {
  const copy = TIER_COPY[locale];
  const pass = 35 + 25 * facts.days;
  const [main, second, third] = [0.6, 0.3, 0.1].map((share) => Math.round(facts.capacity * share));
  const multiDay = facts.days > 1;
  const tiers = [
    tier(`${eventId}-pass`, copy.pass.name(facts.days), pass, main ?? 0),
    tier(
      `${eventId}-day`,
      multiDay ? copy.day.name : copy.early.name,
      multiDay ? 40 : pass * 0.8,
      second ?? 0,
    ),
    facts.camping
      ? tier(`${eventId}-camping`, copy.camping.name, pass + 30, third ?? 0)
      : tier(`${eventId}-vip`, copy.vip.name, pass * 1.8, third ?? 0),
  ];
  const why = [
    copy.pass.why(facts.days),
    multiDay ? copy.day.why : copy.early.why,
    facts.camping ? copy.camping.why : copy.vip.why,
  ];
  return { tiers, rationales: tiers.map((t, i) => ({ tierId: t.id, rationale: why[i] ?? '' })) };
}

/** The no-key path of POST /organizer/events: an event and three tiers from templates. */
export function generateEvent(
  request: OrganizerEventCreateRequest,
  locale: Locale,
  takenIds: ReadonlySet<string>,
): OrganizerEventCreateResponse {
  const facts = readBrief(request.brief);
  const base = slugOf(request.name);
  let organizerId = base;
  for (let n = 2; takenIds.has(`${organizerId}-2027`); n += 1) organizerId = `${base}-${n}`;
  const eventId = `${organizerId}-2027`;
  const theme = { ...buildStudioTheme(request.accent, request.name), id: organizerId };
  const month = String(facts.month).padStart(2, '0');
  const start = new Date(`2027-${month}-20T17:00:00+03:00`);
  const end = new Date(start.getTime() + (facts.days - 1) * 86_400_000 + 6.98 * 3_600_000);
  const { tiers, rationales } = tiersFor(eventId, facts, locale);

  const event: CatalogEvent = {
    id: eventId,
    organizerId,
    brand: organizerId,
    kind: 'festival',
    name: request.name,
    zone: 'arena',
    startsAt: start.toISOString(),
    endsAt: end.toISOString(),
    tags: facts.tags,
    minAge: null,
    description: request.brief,
    artists: [],
    demo: true,
    energy: facts.energy,
    theme,
    tiers,
  };
  return organizerEventCreateResponseSchema.parse({
    organizer: { id: organizerId, name: request.name, theme },
    event,
    tierRationales: rationales,
    mode: 'demo',
  });
}
