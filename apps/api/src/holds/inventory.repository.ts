import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { Pool } from 'pg';
import type { Database } from '../database/database.types.js';
import type { HoldRecord } from './hold.mapper.js';
import {
  FIND_LIVE_SESSION_TIER_HOLD,
  INSERT_HOLD,
  LOCK_SESSION_TIER,
  RELEASE_EXPIRED_HOLDS,
  RELEASE_HOLD,
  RELEASE_SESSION_TIER_HOLDS,
  RESERVE_TICKETS,
  TIERS_WITH_EXPIRED_HOLDS,
} from './inventory.sql.js';

interface HoldRow {
  id: string;
  tier_id: string;
  qty: number;
  expires_at: Date;
  extended: boolean;
  server_now: Date;
}

function toRecord(row: HoldRow): HoldRecord {
  return {
    id: row.id,
    tierId: row.tier_id,
    qty: row.qty,
    expiresAt: row.expires_at,
    extended: row.extended,
    serverNow: row.server_now,
  };
}

/** A hold the reserve made or gave back, and the tier's stock after it when it moved stock. */
export interface Reserved {
  hold: HoldRecord;
  left: number | null;
}

/** Raw SQL for every statement that moves tickets: reserve, release, expire. */
@Injectable()
export class InventoryRepository {
  private readonly pool: Pool;

  constructor(@InjectDrizzle() db: Database) {
    this.pool = db.$client;
  }

  /**
   * The session's hold on the tier for `qty` tickets: its live hold when that is already for
   * `qty`, else a new one that replaces it (keeping its deadline). Null when the tier has fewer
   * than `qty` left once that hold is back; then nothing is written and the old hold stays.
   */
  async reserve(tierId: string, qty: number, sessionId: string): Promise<Reserved | null> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(LOCK_SESSION_TIER, [tierId, sessionId]);
      const live = await client.query<HoldRow>(FIND_LIVE_SESSION_TIER_HOLD, [tierId, sessionId]);
      const [current] = live.rows;
      if (current?.qty === qty) {
        await client.query('COMMIT');
        return { hold: toRecord(current), left: null };
      }
      await client.query(RELEASE_SESSION_TIER_HOLDS, [tierId, sessionId]);
      const reserved = await client.query<{ available: number }>(RESERVE_TICKETS, [tierId, qty]);
      const [stock] = reserved.rows;
      if (!stock) {
        await client.query('ROLLBACK');
        return null;
      }
      const replaced = current?.id ?? null;
      const inserted = await client.query<HoldRow>(INSERT_HOLD, [tierId, qty, sessionId, replaced]);
      await client.query('COMMIT');
      const [row] = inserted.rows;
      if (!row) throw new Error('INSERT ... RETURNING returned no row');
      return { hold: toRecord(row), left: stock.available };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  /** The hold's tier when this session's active hold was released and its tickets returned. */
  async release(holdId: string, sessionId: string): Promise<string | null> {
    const { rows } = await this.pool.query<{ id: string }>(RELEASE_HOLD, [holdId, sessionId]);
    return rows[0]?.id ?? null;
  }

  /** Expires every overdue hold (of one tier, if given); answers how many tickets went back. */
  async releaseExpired(tierId: string | null = null): Promise<number> {
    const { rows } = await this.pool.query<{ qty: number }>(RELEASE_EXPIRED_HOLDS, [tierId]);
    return rows.reduce((sum, row) => sum + row.qty, 0);
  }

  async tiersWithExpiredHolds(): Promise<string[]> {
    const { rows } = await this.pool.query<{ tier_id: string }>(TIERS_WITH_EXPIRED_HOLDS);
    return rows.map((row) => row.tier_id);
  }
}
