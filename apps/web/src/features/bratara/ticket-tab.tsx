import { Ticket } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useMessages } from '@/features/i18n/use-messages';
import { ThemeScope } from '@/features/theme/theme-scope';
import { ticketMessages } from '@/features/ticket/messages';
import { type Purchase, useLatestPurchase } from '@/features/ticket/purchase-store';
import { useTicket } from '@/features/ticket/use-ticket';
import { EmptyState } from '@/shared/states/empty-state';
import { ErrorState } from '@/shared/states/error-state';
import { brataraMessages } from './messages';
import { useBrataraStore } from './store';

/** Loaded on demand, so the QR library stays out of the main bundle. */
const TicketQr = lazy(() => import('@/features/ticket/ticket-qr'));
const QR_SIZE = 150;

function LiveTicket({ purchase }: { purchase: Purchase }) {
  const t = useMessages(ticketMessages);
  const close = useBrataraStore((s) => s.close);
  const [first] = purchase.tickets;
  const { data: ticket, isError, refetch } = useTicket(first?.id);
  if (!first) return null;
  if (!ticket && isError) return <ErrorState message={t.error} onRetry={() => void refetch()} />;

  return (
    <div className="flex flex-col gap-3">
      {ticket ? (
        <ThemeScope
          theme={ticket.theme}
          className="flex flex-col items-center gap-3 rounded-[18px] border border-line-strong bg-surface p-[18px]"
        >
          <span className="eyebrow">{t.tab.title(purchase.eventName)}</span>
          <Suspense fallback={<Skeleton className="size-[182px] rounded-[18px]" />}>
            <TicketQr token={ticket.qrToken} size={QR_SIZE} label={t.qr(ticket.holderName)} />
          </Suspense>
          <span className="text-[17px] font-bold">{ticket.holderName}</span>
          <span className="text-[13px] text-fg-2">
            {ticket.tierName} · {t.of(1, purchase.tickets.length)}
          </span>
        </ThemeScope>
      ) : (
        <Skeleton className="h-72 rounded-[18px]" />
      )}
      <Button asChild>
        <Link to={`/ticket/${first.id}`} onClick={close}>
          {t.tab.open}
        </Link>
      </Button>
    </div>
  );
}

/** The latest ticket with its QR; before any purchase, a way back to the events. */
export function TicketTab() {
  const m = useMessages(brataraMessages);
  const close = useBrataraStore((s) => s.close);
  const purchase = useLatestPurchase();
  if (purchase) return <LiveTicket purchase={purchase} />;

  return (
    <EmptyState
      icon={Ticket}
      title={m.ticket.emptyTitle}
      body={m.ticket.emptyBody}
      className="flex-1 justify-center"
    >
      <Button variant="secondary" size="sm" className="border-fg" asChild>
        <Link to="/universe" onClick={close}>
          {m.ticket.browse}
        </Link>
      </Button>
    </EmptyState>
  );
}
