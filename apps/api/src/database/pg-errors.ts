const UNIQUE_VIOLATION = '23505';

/** Drizzle wraps the driver's error, so the Postgres code can sit anywhere in the `cause` chain. */
export function isUniqueViolation(error: unknown): boolean {
  for (let current = error; current instanceof Error; current = current.cause) {
    if ('code' in current && current.code === UNIQUE_VIOLATION) return true;
  }
  return false;
}
