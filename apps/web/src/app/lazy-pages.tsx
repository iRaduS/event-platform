import { lazy } from 'react';

/** Pages off the first screen's path load on demand, so the main chunk ships less code. */
export const BrataraLabPage = lazy(() =>
  import('@/features/lab/bratara-lab-page').then((m) => ({ default: m.BrataraLabPage })),
);
export const CheckoutPage = lazy(() =>
  import('@/features/checkout/checkout-page').then((m) => ({ default: m.CheckoutPage })),
);
export const DropLabPage = lazy(() => import('@/features/drops/drop-lab-page'));
export const EventPage = lazy(() =>
  import('@/features/event/event-page').then((m) => ({ default: m.EventPage })),
);
export const PassportPage = lazy(() => import('@/features/passport/passport-page'));
export const StudioPage = lazy(() => import('@/features/studio/studio-page'));
/** The QR library ships only with the ticket. */
export const TicketPage = lazy(() => import('@/features/ticket/ticket-page'));
export const UniversePage = lazy(() =>
  import('@/features/universe/universe-page').then((m) => ({ default: m.UniversePage })),
);
