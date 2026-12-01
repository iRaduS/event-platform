import { PROFILE_LIST_MAX } from '@eps/contracts';
import { type SQL, sql } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';

/** Moves `id` to the end of the list (newest), once, keeping the newest PROFILE_LIST_MAX ids. */
export function withNewest(list: PgColumn, id: string): SQL {
  const appended = sql`array_append(array_remove(${list}, ${id}::text), ${id}::text)`;
  return sql`(${appended})[greatest(cardinality(${appended}) - ${PROFILE_LIST_MAX - 1}, 1):]`;
}

export function without(list: PgColumn, id: string): SQL {
  return sql`array_remove(${list}, ${id}::text)`;
}
