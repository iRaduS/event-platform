import type { Ticket } from '@eps/contracts';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useMessages } from '@/features/i18n/use-messages';
import { ticketMessages } from './messages';
import { purchaseOfTicket, usePurchaseStore } from './purchase-store';

const NAV =
  'grid size-11 place-items-center rounded-full border border-line-strong text-fg aria-disabled:pointer-events-none aria-disabled:opacity-40';

/** The named ticket with its QR; the order's other tickets are one tap away. */
export function TicketCard({ ticket, children }: { ticket: Ticket; children: ReactNode }) {
  const m = useMessages(ticketMessages);
  const purchase = usePurchaseStore((s) => purchaseOfTicket(s.purchases, ticket.id));
  const siblings = purchase?.tickets ?? [];
  const index = siblings.findIndex((t) => t.id === ticket.id);
  const prev = siblings[index - 1];
  const next = siblings[index + 1];

  return (
    <div className="flex max-w-[480px] min-w-0 flex-[1_1_340px] flex-col items-center gap-3.5 rounded-card border border-line-strong bg-surface p-[18px]">
      {siblings.length > 1 && (
        <div className="flex items-center justify-between self-stretch">
          <Link
            to={prev ? `/ticket/${prev.id}` : '#'}
            aria-label={m.prev}
            aria-disabled={!prev}
            className={NAV}
          >
            <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={2.4} />
          </Link>
          <span aria-live="polite" className="text-sm font-bold">
            {m.of(index + 1, siblings.length)}
          </span>
          <Link
            to={next ? `/ticket/${next.id}` : '#'}
            aria-label={m.next}
            aria-disabled={!next}
            className={NAV}
          >
            <ChevronRight aria-hidden="true" className="size-4" strokeWidth={2.4} />
          </Link>
        </div>
      )}
      {children}
      <div className="flex flex-col items-center gap-0.5 text-center">
        <span className="text-xl font-bold">{ticket.holderName}</span>
        <span className="text-sm text-fg-2">{ticket.tierName}</span>
      </div>
      <span className="text-center text-[12.5px] text-fg-2">{m.show}</span>
    </div>
  );
}
