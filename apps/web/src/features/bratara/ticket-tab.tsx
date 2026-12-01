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
import { brataraMessages } from './messages';
import { useBrataraStore } from './store';

/** Loaded on demand, so the QR library stays out of the main bundle. */
const TicketQr = lazy(() => import('@/features/ticket/ticket-qr'));
const QR_SIZE = 150;

function LiveTicket({ purchase }: { purchase: Purchase }) {
  const t = useMessages(ticketMessages);
  const close = useBrataraStore((s) => s.close);
  const [first] = purchase.tickets;
  const { data: ticket } = useTicket(first?.id);
  if (!first) return null;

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
    <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-[18px] border border-dashed border-line-strong px-3 py-8 text-center">
      <Ticket aria-hidden="true" className="size-9 text-fg-2" strokeWidth={1.6} />
      <span className="text-[17px] font-bold">{m.ticket.emptyTitle}</span>
      <span className="max-w-[30ch] text-sm leading-[1.45] text-fg-2">{m.ticket.emptyBody}</span>
      <Button variant="secondary" size="sm" className="border-fg" asChild>
        <Link to="/universe" onClick={close}>
          {m.ticket.browse}
        </Link>
      </Button>
    </div>
  );
}
