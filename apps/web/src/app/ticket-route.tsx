import { lazy, Suspense } from 'react';

/** Lazy, so the QR library ships only with the ticket, not in the main bundle. */
const TicketPage = lazy(() => import('@/features/ticket/ticket-page'));

export function TicketRoute() {
  return (
    <Suspense fallback={null}>
      <TicketPage />
    </Suspense>
  );
}
