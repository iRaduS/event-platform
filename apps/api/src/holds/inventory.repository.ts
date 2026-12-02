import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { Pool } from 'pg';
import type { Database } from '../database/database.types.js';
import type { HoldRecord } from './hold.mapper.js';
import {
  INSERT_HOLD,
  LOCK_SESSION_TIER,
  RELEASE_EXPIRED_HOLDS,
  RELEASE_HOLD,
  RELEASE_SESSION_TIER_HOLDS,
  RESERVE_TICKETS,
} from './inventory.sql.js';

interface HoldRow {
  id: string;
  tier_id: string;
  qty: number;
  expires_at: Date;
  extended: boolean;
  server_now: Date;
}

/** Raw SQL for every statement that moves tickets: reserve, release, expire. */
@Injectable()
export class InventoryRepository {
  private readonly pool: Pool;

  constructor(@InjectDrizzle() db: Database) {
    this.pool = db.$client;
  }

  /**
   * The hold, replacing this session's active hold on the tier, or null when the tier has fewer
   * than `qty` left once that hold is back; then nothing is written and the old hold stays.
   */
  async reserve(tierId: string, qty: number, sessionId: string): Promise<HoldRecord | null> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(LOCK_SESSION_TIER, [tierId, sessionId]);
      await client.query(RELEASE_SESSION_TIER_HOLDS, [tierId, sessionId]);
      const reserved = await client.query(RESERVE_TICKETS, [tierId, qty]);
      if (reserved.rowCount === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      const { rows } = await client.query<HoldRow>(INSERT_HOLD, [tierId, qty, sessionId]);
      await client.query('COMMIT');
      const [row] = rows;
      if (!row) throw new Error('INSERT ... RETURNING returned no row');
      return {
        id: row.id,
        tierId: row.tier_id,
        qty: row.qty,
        expiresAt: row.expires_at,
        extended: row.extended,
        serverNow: row.server_now,
      };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  /** True when this session's active hold was released and its tickets returned. */
  async release(holdId: string, sessionId: string): Promise<boolean> {
    const { rowCount } = await this.pool.query(RELEASE_HOLD, [holdId, sessionId]);
    return rowCount === 1;
  }

  /** Expires every overdue hold; answers how many tickets went back on sale. */
  async releaseExpired(): Promise<number> {
    const { rows } = await this.pool.query<{ qty: number }>(RELEASE_EXPIRED_HOLDS);
    return rows.reduce((sum, row) => sum + row.qty, 0);
  }
}
