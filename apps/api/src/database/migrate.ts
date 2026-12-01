import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { Pool } from 'pg';

/** Committed SQL migrations; the same relative path from src/ (tests) and dist/ (runtime). */
const MIGRATIONS_FOLDER = join(import.meta.dirname, '..', '..', 'drizzle');

/** Any constant shared by every API instance; it names the lock, nothing else. */
const MIGRATION_LOCK_ID = 7_201_027;

/**
 * Applies pending migrations before the API serves anything. The advisory lock lives on one
 * connection, so two instances starting together run them one after the other.
 */
export async function runMigrations(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('select pg_advisory_lock($1)', [MIGRATION_LOCK_ID]);
    await migrate(drizzle({ client }), { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    // Closing the connection drops the lock even when a migration failed half-way.
    client.release(true);
  }
}
