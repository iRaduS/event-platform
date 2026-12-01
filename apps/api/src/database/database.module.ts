import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { Env } from '../config/env.schema.js';

/** Fail fast when Postgres is unreachable instead of queueing requests. */
const CONNECTION_TIMEOUT_MS = 2_000;

/**
 * Drizzle on node-postgres for everything except the hold and expiry paths,
 * which use raw SQL. Inject it with `@InjectDrizzle()` and the `Database` type.
 */
@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        drizzle,
        connection: {
          connectionString: config.get('DATABASE_URL', { infer: true }),
          connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
        },
      }),
    }),
  ],
})
export class DatabaseModule {}
