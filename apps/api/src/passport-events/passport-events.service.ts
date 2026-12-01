import type { StampId } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { Database } from '../database/database.types.js';
import { passportEvents } from '../database/schema/index.js';

/** Records what a session did; GET /passport (S12) derives stamps and level from these rows. */
@Injectable()
export class PassportEventsService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** Each kind is stored once per session; repeating it is a no-op. */
  async record(sessionId: string, kind: StampId): Promise<void> {
    await this.db.insert(passportEvents).values({ sessionId, kind }).onConflictDoNothing();
  }
}
