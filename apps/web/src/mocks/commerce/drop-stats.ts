import type { DropResponses, DropStatsResponse } from '@eps/contracts';
import { eventsWithStock, tierTotals } from './inventory';

/** POST /holds answers since this tab's mock started, like the API's counter since boot. */
const responses: DropResponses = { created: 0, soldOut: 0, rateLimited: 0, blocked: 0 };

export function countHoldResponse(kind: keyof DropResponses): void {
  responses[kind] += 1;
}

/** GET /drops/stats: every drop tier's counts, read from the mock inventory. */
export function dropStats(): DropStatsResponse {
  const tiers = eventsWithStock().flatMap((event) =>
    event.tiers
      .filter((tier) => tier.drop)
      .map((tier) => {
        const { available, held, sold } = tierTotals(tier.id);
        return {
          tierId: tier.id,
          eventId: event.id,
          name: tier.name,
          capacity: tier.capacity,
          available,
          heldTickets: held,
          soldTickets: sold,
          oversold: Math.max(0, held + sold - tier.capacity),
        };
      }),
  );
  return { tiers, responses: { ...responses }, updatedAt: new Date().toISOString() };
}
