import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { z } from 'zod';

/** Reads a JSON file under DATA_DIR and validates it, so a reshaped dataset fails loudly at boot. */
export async function readDataFile<T extends z.ZodType>(
  dataDir: string,
  relativePath: string,
  schema: T,
): Promise<z.output<T>> {
  const raw: unknown = JSON.parse(await readFile(join(dataDir, relativePath), 'utf8'));
  return schema.parse(raw);
}
