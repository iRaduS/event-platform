// Critical-path e2e tests (holds and orders) against the real AppModule. Each file starts its
// own Postgres container (Testcontainers), so files run in parallel without sharing a port.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.e2e-spec.ts'],
    testTimeout: 30_000,
    hookTimeout: 180_000,
  },
});
