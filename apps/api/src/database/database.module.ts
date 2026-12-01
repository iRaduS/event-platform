import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { Env } from '../config/env.schema.js';
import { runMigrations } from './migrate.js';
import * as schema from './schema/index.js';

/** Fail fast when Postgres is unreachable instead of queueing requests. */
const CONNECTION_TIMEOUT_MS = 2_000;

/** Enough for a drop burst on one instance, well under Postgres' default 100 connections. */
const POOL_SIZE = 20;

/**
 * Drizzle on node-postgres for everything except the hold and expiry paths, which use raw
 * SQL on `db.$client`. Inject it with `@InjectDrizzle()` and the `Database` type. Nothing
 * that injects it is created before the migrations have run.
 */
@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (config: ConfigService<Env, true>) => {
        const pool = new Pool({
          connectionString: config.get('DATABASE_URL', { infer: true }),
          connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
          max: POOL_SIZE,
        });
        await runMigrations(pool);
        return { db: drizzle({ client: pool, schema }) };
      },
    }),
  ],
})
export class DatabaseModule {}
