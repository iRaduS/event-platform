import type { DependencyStatus, HealthResponse } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import { withTimeout } from '../common/with-timeout.js';
import type { Database } from '../database/database.types.js';
import { MlClient } from '../ml/ml.client.js';

const CHECK_TIMEOUT_MS = 1_500;

@Injectable()
export class HealthService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly ml: MlClient,
  ) {}

  async check(): Promise<HealthResponse> {
    const [db, ml] = await Promise.all([this.checkDb(), this.checkMl()]);
    return { db, ml };
  }

  private async checkDb(): Promise<DependencyStatus> {
    try {
      await withTimeout(this.db.execute(sql`select 1`), CHECK_TIMEOUT_MS);
      return 'ok';
    } catch {
      return 'down';
    }
  }

  private async checkMl(): Promise<DependencyStatus> {
    return (await this.ml.isHealthy(CHECK_TIMEOUT_MS)) ? 'ok' : 'down';
  }
}
