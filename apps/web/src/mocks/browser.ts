import { setupWorker } from 'msw/browser';
import { catalogHandlers } from './handlers/catalog';
import { profileHandlers } from './handlers/profile';

const worker = setupWorker(...catalogHandlers, ...profileHandlers);

/** Development only (`pnpm dev:mock`): answers /api in the browser until the backend lands. */
export async function startMockWorker(): Promise<void> {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
}
