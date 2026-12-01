import { Ticket } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useMessages } from '@/features/i18n/use-messages';
import { brataraMessages } from './messages';
import { useBrataraStore } from './store';

/** No tickets until checkout exists (S11): the empty state points back to the events. */
export function TicketTab() {
  const m = useMessages(brataraMessages);
  const close = useBrataraStore((s) => s.close);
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
