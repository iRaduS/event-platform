import { getTableColumns, type SQL, sql } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';

/** `SET col = excluded.col` for an upsert, limited to the listed columns. */
export function excludedSet<T extends PgTable, K extends keyof T['_']['columns'] & string>(
  table: T,
  keys: readonly K[],
): Record<K, SQL> {
  const wanted = new Set<string>(keys);
  const entries = Object.entries(getTableColumns(table))
    .filter(([key]) => wanted.has(key))
    .map(([key, column]) => [key, sql.raw(`excluded."${column.name}"`)]);
  return Object.fromEntries(entries) as Record<K, SQL>;
}
