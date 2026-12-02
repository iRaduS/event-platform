import { lazy } from 'react';

/** Pages off the first screen's path load on demand, so the main chunk ships less code. */
export const CheckoutPage = lazy(() =>
  import('@/features/checkout/checkout-page').then((m) => ({ default: m.CheckoutPage })),
);
export const PassportPage = lazy(() => import('@/features/passport/passport-page'));
export const StudioPage = lazy(() => import('@/features/studio/studio-page'));
/** The QR library ships only with the ticket. */
export const TicketPage = lazy(() => import('@/features/ticket/ticket-page'));
