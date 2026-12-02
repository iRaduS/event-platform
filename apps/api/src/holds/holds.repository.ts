import { HOLD_EXTENSION_MINUTES } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt, sql } from 'drizzle-orm';
import type { Database } from '../database/database.types.js';
import { holds, ticketTiers } from '../database/schema/index.js';
import type { HoldRecord } from './hold.mapper.js';
import type { HoldState } from './hold-state.js';

const holdRecord = {
  id: holds.id,
  tierId: holds.tierId,
  qty: holds.qty,
  expiresAt: holds.expiresAt,
  extended: holds.extended,
  // Parsed like the timestamp column, so it arrives as a Date.
  serverNow: sql<Date>`now()`.mapWith(holds.expiresAt),
};

/** Hold reads and the extension; every statement that moves tickets is in InventoryRepository. */
@Injectable()
export class HoldsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** Adds the one extension to this session's active, unexpired, never-extended hold. */
  async extend(holdId: string, sessionId: string): Promise<HoldRecord | undefined> {
    const [hold] = await this.db
      .update(holds)
      .set({
        expiresAt: sql`${holds.expiresAt} + make_interval(mins => ${HOLD_EXTENSION_MINUTES})`,
        extended: true,
      })
      .where(
        and(
          eq(holds.id, holdId),
          eq(holds.sessionId, sessionId),
          eq(holds.status, 'active'),
          eq(holds.extended, false),
          gt(holds.expiresAt, sql`now()`),
        ),
      )
      .returning(holdRecord);
    return hold;
  }

  async findState(holdId: string, sessionId: string): Promise<HoldState | undefined> {
    const [hold] = await this.db
      .select({
        status: holds.status,
        extended: holds.extended,
        expired: sql<boolean>`${holds.expiresAt} <= now()`,
      })
      .from(holds)
      .where(and(eq(holds.id, holdId), eq(holds.sessionId, sessionId)));
    return hold;
  }

  async available(tierId: string): Promise<number | undefined> {
    const [tier] = await this.db
      .select({ available: ticketTiers.available })
      .from(ticketTiers)
      .where(eq(ticketTiers.id, tierId));
    return tier?.available;
  }
}
