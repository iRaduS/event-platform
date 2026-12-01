import { type SQL, sql } from 'drizzle-orm';

/** `'a', 'b'` for a CHECK constraint over a list of code constants (never user input). */
export function sqlStringList(values: readonly string[]): SQL {
  return sql.raw(values.map((value) => `'${value}'`).join(', '));
}
