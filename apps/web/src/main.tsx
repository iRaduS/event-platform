import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { router } from '@/app/router';
import { BUILTIN_THEMES } from '@/features/theme/builtin-themes';
import { registerTheme } from '@/features/theme/theme-registry';
import './index.css';

/** `pnpm dev:mock` (Vite mode `mock`) answers /api from MSW; production builds drop this branch. */
async function startMocks(): Promise<void> {
  if (import.meta.env.DEV && import.meta.env.MODE === 'mock') {
    const { startMockWorker } = await import('@/mocks/browser');
    await startMockWorker();
  }
}

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html is missing #root');
}

for (const theme of Object.values(BUILTIN_THEMES)) registerTheme(theme);

const queryClient = new QueryClient();

void startMocks().then(() => {
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <RouterProvider router={router} />
        </MotionConfig>
      </QueryClientProvider>
    </StrictMode>,
  );
});
