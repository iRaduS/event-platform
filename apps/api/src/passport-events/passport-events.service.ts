import { type PassportLevel, type PassportResponse, STAMP_IDS, type StampId } from '@eps/contracts';
import { Injectable, Logger } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import { toVenueIso } from '../common/venue-time.js';
import type { Database } from '../database/database.types.js';
import { passportEvents } from '../database/schema/index.js';

/** CLAUDE.md: 5 stamps → 4, at least 3 → 3, at least 2 → 2, otherwise 1. */
function levelFor(earned: number): PassportLevel {
  if (earned >= STAMP_IDS.length) return 4;
  if (earned >= 3) return 3;
  return earned >= 2 ? 2 : 1;
}

/** Records what a session did; GET /passport derives the stamps and the level from these rows. */
@Injectable()
export class PassportEventsService {
  private readonly logger = new Logger(PassportEventsService.name);

  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** Each kind is stored once per session; repeating it is a no-op. */
  async record(sessionId: string, kind: StampId): Promise<void> {
    await this.db.insert(passportEvents).values({ sessionId, kind }).onConflictDoNothing();
  }

  /**
   * For stamps earned by a hold or an order that already exists: a failure is logged, never
   * thrown, so the visitor never sees an error for tickets they did get.
   */
  async recordAfterPurchaseStep(sessionId: string, kind: StampId): Promise<void> {
    await this.record(sessionId, kind).catch((error: unknown) => {
      this.logger.warn(`Stamp ${kind} not recorded: ${String(error)}`);
    });
  }

  async passport(sessionId: string): Promise<PassportResponse> {
    const rows = await this.db
      .select({ kind: passportEvents.kind, createdAt: passportEvents.createdAt })
      .from(passportEvents)
      .where(eq(passportEvents.sessionId, sessionId));
    const earned = new Map(rows.map((row) => [row.kind, toVenueIso(row.createdAt)]));
    return {
      stamps: STAMP_IDS.map((id) => ({ id, earnedAt: earned.get(id) ?? null })),
      level: levelFor(earned.size),
    };
  }
}
