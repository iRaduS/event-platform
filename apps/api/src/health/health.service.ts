import type { DependencyStatus, HealthResponse, RedisStatus } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import { withTimeout } from '../common/with-timeout.js';
import type { Database } from '../database/database.types.js';
import { MlClient } from '../ml/ml.client.js';
import { SharedStore } from '../shared-state/shared-store.js';

const CHECK_TIMEOUT_MS = 1_500;

@Injectable()
export class HealthService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly ml: MlClient,
    private readonly store: SharedStore,
  ) {}

  async check(): Promise<HealthResponse> {
    const [db, ml, redis] = await Promise.all([this.checkDb(), this.checkMl(), this.checkRedis()]);
    return { db, ml, redis };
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

  private async checkRedis(): Promise<RedisStatus> {
    if (!this.store.shared) return 'off';
    return (await this.store.ping()) ? 'ok' : 'down';
  }
}
