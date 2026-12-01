import { createBrowserRouter } from 'react-router';
import { DISCOVERY_THEME_ID } from '@/features/theme/builtin-themes';
import { EventPage } from '@/features/catalog/event-page';
import { BrataraLabPage } from '@/features/lab/bratara-lab-page';
import { PortalPage } from '@/features/portal/portal-page';
import { QuizPage } from '@/features/quiz/quiz-page';
import { UniversePage } from '@/features/universe/universe-page';
import { PlaceholderPage } from './placeholder-page';
import { RootLayout } from './root-layout';
import type { RouteHandle } from './route-handle';

const discovery = { theme: DISCOVERY_THEME_ID } satisfies RouteHandle;
const fromScreen = { theme: 'screen' } satisfies RouteHandle;
const platform = { theme: 'platform' } satisfies RouteHandle;

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: '/', element: <PortalPage />, handle: discovery },
      { path: '/quiz', element: <QuizPage />, handle: discovery },
      { path: '/universe', element: <UniversePage />, handle: discovery },
      { path: '/e/:id', element: <EventPage />, handle: fromScreen },
      {
        path: '/checkout',
        element: <PlaceholderPage screen="checkout" />,
        handle: { theme: 'screen', bratara: 'timer-only' } satisfies RouteHandle,
      },
      { path: '/ticket/:id', element: <PlaceholderPage screen="ticket" />, handle: fromScreen },
      { path: '/passport', element: <PlaceholderPage screen="passport" />, handle: platform },
      { path: '/studio', element: <PlaceholderPage screen="studio" />, handle: platform },
      { path: '/lab/bratara', element: <BrataraLabPage />, handle: fromScreen },
      { path: '/lab/drop', element: <PlaceholderPage screen="drop" />, handle: platform },
      { path: '*', element: <PlaceholderPage screen="notFound" />, handle: platform },
    ],
  },
]);
