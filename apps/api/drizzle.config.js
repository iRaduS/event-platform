// `pnpm --filter @eps/api db:generate --name=<change>` writes a SQL migration from the schema.
// Commit it; the API applies pending migrations at startup.
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema/index.ts',
  out: './drizzle',
});
