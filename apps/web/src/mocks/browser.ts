import { setupWorker } from 'msw/browser';
import { agentHandlers } from './handlers/agent';
import { catalogHandlers } from './handlers/catalog';
import { commerceHandlers } from './handlers/commerce';
import { organizerHandlers } from './handlers/organizer';
import { profileHandlers } from './handlers/profile';
import { weatherHandlers } from './handlers/weather';

const worker = setupWorker(
  ...catalogHandlers,
  ...profileHandlers,
  ...commerceHandlers,
  ...weatherHandlers,
  ...agentHandlers,
  ...organizerHandlers,
);

/** Development only (`pnpm dev:mock`): answers /api in the browser until the backend lands. */
export async function startMockWorker(): Promise<void> {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
}
