import { and, eq, sql } from 'drizzle-orm';
import type { Database } from '../../src/database/database.types.js';
import { holds, ticketTiers } from '../../src/database/schema/index.js';

/** Gives a tier exactly `tickets`, as if freshly on sale. */
export async function setStock(db: Database, tierId: string, tickets: number): Promise<void> {
  await db
    .update(ticketTiers)
    .set({ capacity: tickets, available: tickets })
    .where(eq(ticketTiers.id, tierId));
}

export async function available(db: Database, tierId: string): Promise<number> {
  const [tier] = await db
    .select({ available: ticketTiers.available })
    .from(ticketTiers)
    .where(eq(ticketTiers.id, tierId));
  if (!tier) throw new Error(`No tier ${tierId}`);
  return tier.available;
}

export async function activeHeldTickets(db: Database, tierId: string): Promise<number> {
  const [row] = await db
    .select({ tickets: sql<number>`coalesce(sum(${holds.qty}), 0)::int` })
    .from(holds)
    .where(and(eq(holds.tierId, tierId), eq(holds.status, 'active')));
  return row?.tickets ?? 0;
}

export async function activeHolds(
  db: Database,
  sessionId: string,
  tierId: string,
): Promise<number> {
  const [row] = await db
    .select({ holds: sql<number>`count(*)::int` })
    .from(holds)
    .where(
      and(eq(holds.sessionId, sessionId), eq(holds.tierId, tierId), eq(holds.status, 'active')),
    );
  return row?.holds ?? 0;
}

/** Moves a hold's clock back, as if `seconds` had passed since it was made. */
export async function ageHold(db: Database, holdId: string, seconds: number): Promise<void> {
  const shift = sql`make_interval(secs => ${seconds})`;
  await db
    .update(holds)
    .set({
      createdAt: sql`${holds.createdAt} - ${shift}`,
      expiresAt: sql`${holds.expiresAt} - ${shift}`,
    })
    .where(eq(holds.id, holdId));
}

export async function holdStatus(db: Database, holdId: string): Promise<string | undefined> {
  const [hold] = await db.select({ status: holds.status }).from(holds).where(eq(holds.id, holdId));
  return hold?.status;
}
