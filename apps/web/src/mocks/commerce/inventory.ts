import { type CatalogEvent, HOLD_EXTENSION_MINUTES, HOLD_MINUTES, type Hold } from '@eps/contracts';
import { MOCK_EVENTS } from '../fixtures/catalog';

const MINUTE_MS = 60_000;

type HoldStatus = 'active' | 'expired' | 'released' | 'ordered';

interface MockHold extends Hold {
  status: HoldStatus;
  createdAt: number;
}

/** Seats left per tier; holds take from it like the API's single UPDATE ... WHERE available >= qty. */
const available = new Map(MOCK_EVENTS.flatMap((e) => e.tiers.map((t) => [t.id, t.available])));
const holds = new Map<string, MockHold>();

/** The API's 30-second job: expired holds give their seats back. Run before every read. */
function sweep(now = Date.now()): void {
  for (const hold of holds.values()) {
    if (hold.status === 'active' && Date.parse(hold.expiresAt) <= now) {
      hold.status = 'expired';
      available.set(hold.tierId, (available.get(hold.tierId) ?? 0) + hold.qty);
    }
  }
}

/** POST /organizer/events: a generated event joins the catalog with all its seats free. */
export function addEvent(event: CatalogEvent): void {
  MOCK_EVENTS.push(event);
  for (const tier of event.tiers) available.set(tier.id, tier.capacity);
}

/** GET /events with live stock. */
export function eventsWithStock(): CatalogEvent[] {
  sweep();
  return MOCK_EVENTS.map((event) => ({
    ...event,
    tiers: event.tiers.map((t) => ({ ...t, available: available.get(t.id) ?? 0 })),
  }));
}

export function findTier(tierId: string) {
  for (const event of MOCK_EVENTS) {
    const tier = event.tiers.find((t) => t.id === tierId);
    if (tier) return { event, tier };
  }
  return undefined;
}

export type HoldResult = { hold: Hold } | { error: 'not_found' | 'sold_out' };

export function createHold(tierId: string, qty: number): HoldResult {
  sweep();
  const left = available.get(tierId);
  if (left === undefined) return { error: 'not_found' };
  if (left < qty) return { error: 'sold_out' };
  available.set(tierId, left - qty);
  const hold: MockHold = {
    holdId: crypto.randomUUID(),
    tierId,
    qty,
    expiresAt: new Date(Date.now() + HOLD_MINUTES * MINUTE_MS).toISOString(),
    extended: false,
    status: 'active',
    createdAt: Date.now(),
  };
  holds.set(hold.holdId, hold);
  return { hold: publicHold(hold) };
}

function publicHold({ holdId, tierId, qty, expiresAt, extended }: MockHold): Hold {
  return { holdId, tierId, qty, expiresAt, extended };
}

export type ExtendResult =
  { hold: Hold } | { error: 'not_found' | 'hold_expired' | 'already_extended' };

export function extendHold(holdId: string): ExtendResult {
  sweep();
  const hold = holds.get(holdId);
  if (!hold || hold.status === 'released') return { error: 'not_found' };
  if (hold.status !== 'active') return { error: 'hold_expired' };
  if (hold.extended) return { error: 'already_extended' };
  hold.expiresAt = new Date(
    Date.parse(hold.expiresAt) + HOLD_EXTENSION_MINUTES * MINUTE_MS,
  ).toISOString();
  hold.extended = true;
  return { hold: publicHold(hold) };
}

export function releaseHold(holdId: string): boolean {
  sweep();
  const hold = holds.get(holdId);
  if (!hold) return false;
  if (hold.status === 'active') {
    hold.status = 'released';
    available.set(hold.tierId, (available.get(hold.tierId) ?? 0) + hold.qty);
  }
  return true;
}

export type ConsumeResult =
  { hold: Hold; createdAt: number } | { error: 'not_found' | 'hold_expired' | 'already_used' };

/** An order takes an active hold for good; the seats stay sold. */
export function activeHold(holdId: string): ConsumeResult {
  sweep();
  const hold = holds.get(holdId);
  if (!hold || hold.status === 'released') return { error: 'not_found' };
  if (hold.status === 'ordered') return { error: 'already_used' };
  if (hold.status === 'expired') return { error: 'hold_expired' };
  return { hold: publicHold(hold), createdAt: hold.createdAt };
}

/** Tickets in active holds and in paid orders, for GET /drops/stats. */
export function tierTotals(tierId: string): { available: number; held: number; sold: number } {
  sweep();
  let held = 0;
  let sold = 0;
  for (const hold of holds.values()) {
    if (hold.tierId !== tierId) continue;
    if (hold.status === 'active') held += hold.qty;
    if (hold.status === 'ordered') sold += hold.qty;
  }
  return { available: available.get(tierId) ?? 0, held, sold };
}

export function markOrdered(holdId: string): void {
  const hold = holds.get(holdId);
  if (hold) hold.status = 'ordered';
}
