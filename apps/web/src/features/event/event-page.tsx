import { Link, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useEvent } from '@/features/catalog/use-events';
import { useMessages } from '@/features/i18n/use-messages';
import { useScreenTheme } from '@/features/theme/theme-store';
import { WeatherSection } from '@/features/weather/weather-section';
import { isNotFound } from '@/shared/api/client';
import { ErrorState } from '@/shared/states/error-state';
import { CartBar } from './cart-bar';
import { EventHeading } from './event-heading';
import { EventHero } from './event-hero';
import { eventMessages } from './messages';
import { PriceLadder } from './price-ladder';
import { TierList } from './tier-list';

const COLUMNS = 'mx-auto w-full max-w-[1200px] px-5 md:px-16';

/** `/e/:id`: the event in its own theme, its tiers at total price, the price ladder, the cart. */
export function EventPage() {
  const { id = '' } = useParams();
  const m = useMessages(eventMessages);
  const { data: event, isPending, error, refetch } = useEvent(id);
  useScreenTheme(event?.theme);

  if (!event) {
    if (isPending) {
      return (
        <div aria-busy="true" aria-label={m.loading} className="flex flex-col gap-5">
          <Skeleton className="h-[clamp(240px,32vw,420px)] rounded-none" />
          <div className={`${COLUMNS} flex flex-col gap-3`}>
            <Skeleton className="h-11 w-3/4" />
            <Skeleton className="h-28" />
          </div>
        </div>
      );
    }
    if (!isNotFound(error)) {
      return (
        <ErrorState
          message={m.error}
          onRetry={() => void refetch()}
          className={`${COLUMNS} py-12`}
        />
      );
    }
    return (
      <div className={`${COLUMNS} flex flex-col items-start gap-4 py-12`}>
        <p className="text-lg">{m.notFound}</p>
        <Button variant="secondary" size="sm" asChild>
          <Link to="/universe">{m.back}</Link>
        </Button>
      </div>
    );
  }

  return (
    <article className="flex flex-1 flex-col">
      <EventHero event={event} />
      <div className={`${COLUMNS} flex flex-wrap items-start gap-7 pt-6 pb-10`}>
        <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-5">
          <EventHeading event={event} />
          <WeatherSection eventId={event.id} />
          <PriceLadder event={event} />
        </div>
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-3">
          <TierList event={event} />
        </div>
      </div>
      <CartBar event={event} />
    </article>
  );
}
