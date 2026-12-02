import { AGENT_STATIC_TARGETS } from '@eps/contracts';
import { Clock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useMessages } from '@/features/i18n/use-messages';
import { novaTarget } from '@/shared/nova-target';
import { scrollIntoViewGently } from '@/shared/scroll-into-view';
import { ErrorState } from '@/shared/states/error-state';
import { BringList } from './bring-list';
import { DayCard } from './day-card';
import { weatherMessages } from './messages';
import { useWeather } from './use-weather';
import { useWeatherAlertBand } from './use-weather-alert-band';
import { WeatherAlerts } from './weather-alerts';
import { headlineAlert } from './weather-format';
import { WeatherStrip } from './weather-strip';

const SECTION_ID = AGENT_STATIC_TARGETS.weatherPlan;

/** "Plan după vreme" on the event page: the days, one day in detail, alerts, what to bring. */
export function WeatherSection({ eventId }: { eventId: string }) {
  const m = useMessages(weatherMessages);
  const { data, isPending, refetch } = useWeather(eventId);
  const [selected, setSelected] = useState(0);
  const ref = useRef<HTMLElement>(null);
  const { hash } = useLocation();
  useWeatherAlertBand(eventId, data && headlineAlert(data.plan.alerts));

  const ready = data !== undefined;
  useEffect(() => {
    if (ready && hash === `#${SECTION_ID}` && ref.current) scrollIntoViewGently(ref.current);
  }, [ready, hash]);

  const day = data?.days[selected] ?? data?.days[0];
  return (
    <section
      ref={ref}
      id={SECTION_ID}
      {...novaTarget(SECTION_ID)}
      aria-busy={isPending}
      className="flex flex-col gap-4 rounded-card border border-line bg-surface-2 p-4 md:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <h2 className="type-display type-h3">{m.title}</h2>
        {data && (
          <Badge variant="outline" className="border-accent text-accent">
            {m.kind[data.kind]}
          </Badge>
        )}
      </div>
      {isPending && <Skeleton aria-label={m.loading} className="h-40" />}
      {!isPending && !data && <ErrorState message={m.unavailable} onRetry={() => void refetch()} />}
      {data && (
        <>
          <p className="text-[13px] leading-[1.45] text-fg-2">{m.note[data.kind]}</p>
          {data.days.length > 1 && (
            <WeatherStrip days={data.days} selected={selected} onSelect={setSelected} />
          )}
          {day && <DayCard day={day} />}
          <p className="flex items-start gap-2 text-sm">
            <Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
            <span>
              <strong>{m.arrival(data.plan.arrival.time)}</strong> · {data.plan.arrival.note}
            </span>
          </p>
          <WeatherAlerts alerts={data.plan.alerts} />
          <BringList items={data.plan.bring} />
        </>
      )}
    </section>
  );
}
