import { createBrowserRouter } from 'react-router';
import { DISCOVERY_THEME_ID } from '@/features/theme/builtin-themes';
import { EventPage } from '@/features/catalog/event-page';
import { BrataraLabPage } from '@/features/lab/bratara-lab-page';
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
      { path: '/', element: <PlaceholderPage screen="portal" />, handle: discovery },
      { path: '/quiz', element: <PlaceholderPage screen="quiz" />, handle: discovery },
      { path: '/universe', element: <PlaceholderPage screen="universe" />, handle: discovery },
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
