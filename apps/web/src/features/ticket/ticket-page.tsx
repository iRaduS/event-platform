import { Link, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateRange, placeName } from '@/features/catalog/event-format';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { useScreenTheme } from '@/features/theme/theme-store';
import { isNotFound } from '@/shared/api/client';
import { ErrorState } from '@/shared/states/error-state';
import { DayPlan } from './day-plan';
import { ticketMessages } from './messages';
import { TicketCard } from './ticket-card';
import { TicketCountdown } from './ticket-countdown';
import TicketQr from './ticket-qr';
import { useTicket } from './use-ticket';

const QR_SIZE = 200;

/** `/ticket/:id`: the live ticket in its event's theme, the countdown and the day's plan. */
export default function TicketPage() {
  const { id = '' } = useParams();
  const m = useMessages(ticketMessages);
  const locale = useLocale();
  const { data: ticket, isPending, error, refetch } = useTicket(id);
  useScreenTheme(ticket?.theme);

  const wrap = 'mx-auto flex w-full max-w-[1200px] flex-col gap-[22px] px-5 pt-5 pb-14 md:px-16';
  if (!ticket) {
    if (isPending) {
      return (
        <div aria-busy="true" aria-label={m.loading} className={wrap}>
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-80 max-w-[480px] rounded-card" />
        </div>
      );
    }
    if (!isNotFound(error)) {
      return <ErrorState message={m.error} onRetry={() => void refetch()} className={wrap} />;
    }
    return (
      <div className={wrap}>
        <p className="text-lg">{m.missing}</p>
        <Button className="self-start" asChild>
          <Link to="/universe">{m.browse}</Link>
        </Button>
      </div>
    );
  }

  const { event } = ticket;
  return (
    <section className={wrap}>
      <div className="flex flex-col gap-2.5">
        <span className="eyebrow">{m.eyebrow}</span>
        <h1 translate="no" className="type-display type-h1">
          {event.name}
        </h1>
        <span className="text-[15px] text-fg-2">
          {formatDateRange(event, locale)} · {placeName(event)}
        </span>
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <TicketCard ticket={ticket}>
          <TicketQr token={ticket.qrToken} size={QR_SIZE} label={m.qr(ticket.holderName)} />
        </TicketCard>
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-4">
          <TicketCountdown startsAt={event.startsAt} />
          <DayPlan event={event} zone={placeName(event)} />
        </div>
      </div>
    </section>
  );
}
