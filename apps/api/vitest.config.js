// Critical-path e2e tests (holds and orders) against the real AppModule. Each file starts its
// own Postgres container (Testcontainers), so files run in parallel without sharing a port.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.e2e-spec.ts'],
    testTimeout: 30_000,
    hookTimeout: 180_000,
    // Seven containers booting at once overrun a laptop's Docker VM (health checks time out);
    // three at a time is also faster.
    maxWorkers: 3,
  },
});
