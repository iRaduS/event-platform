import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';
import type * as schema from './schema/index.js';

/**
 * The injected Drizzle database. `$client` is the pg pool, used directly only by the
 * raw-SQL hold and expiry paths.
 */
export type Database = NodePgDatabase<typeof schema> & { $client: Pool };

/** A Drizzle transaction, for repositories that take part in one. */
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
