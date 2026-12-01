import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

/** The injected Drizzle database; S3 narrows it with the schema. */
export type Database = NodePgDatabase;
