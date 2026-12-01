import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { Env } from '../config/env.schema.js';
import { runMigrations } from './migrate.js';
import * as schema from './schema/index.js';

/**
 * pg-pool uses this for connecting and for waiting on a free connection alike. A drop queues
 * hundreds of requests behind the pool for a few seconds, which must not turn into 500s; past
 * this, Postgres counts as unavailable. Health checks keep their own 1.5 s limit.
 */
const CONNECTION_TIMEOUT_MS = 10_000;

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
