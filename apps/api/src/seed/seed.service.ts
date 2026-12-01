import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { Env } from '../config/env.schema.js';
import type { Database } from '../database/database.types.js';
import { events } from '../database/schema/index.js';
import { loadBuiltinThemes } from '../themes/seed-themes.js';
import { loadSeedRows } from './seed-rows.js';
import { SEED_LOCK_ID } from './seed.constants.js';
import { upsertCatalog } from './upsert-catalog.js';

/** Loads data/generated/ into Postgres in one transaction. Idempotent: rows are upserted by id. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);
  private readonly dataDir: string;

  constructor(
    @InjectDrizzle() private readonly db: Database,
    config: ConfigService<Env, true>,
  ) {
    this.dataDir = config.get('DATA_DIR', { infer: true });
  }

  /** A fresh database is seeded before the API starts listening. */
  async onApplicationBootstrap(): Promise<void> {
    await this.seed({ onlyIfEmpty: true });
  }

  async seed({ onlyIfEmpty }: { onlyIfEmpty: boolean }): Promise<void> {
    const rows = await loadSeedRows(this.dataDir, await loadBuiltinThemes(this.dataDir));
    const seeded = await this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(${SEED_LOCK_ID})`);
      if (onlyIfEmpty && (await tx.$count(events)) > 0) return false;
      await upsertCatalog(tx, rows);
      return true;
    });
    if (seeded) {
      const { events: eventRows, tiers, posts } = rows;
      this.logger.log(
        `Seeded ${eventRows.length} events, ${tiers.length} tiers and ${posts.length} posts`,
      );
    }
  }
}
