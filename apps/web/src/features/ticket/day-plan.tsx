import type { TicketEventSummary } from '@eps/contracts';
import { TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDayMonth, formatVenueTime } from '@/features/catalog/event-format';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { weatherMessages } from '@/features/weather/messages';
import { useWeather } from '@/features/weather/use-weather';
import { cn } from '@/lib/utils';
import { ticketMessages } from './messages';

const CHIP =
  'inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-semibold';
const UV_ALERT = 6;

/** The first day: weather chips, arrival from the weather plan, the start, what to bring. */
export function DayPlan({ event, zone }: { event: TicketEventSummary; zone: string }) {
  const m = useMessages(ticketMessages).plan;
  const w = useMessages(weatherMessages);
  const locale = useLocale();
  const { data } = useWeather(event.id);
  const day = data?.days[0];
  const round = Math.round;

  return (
    <div className="flex flex-col gap-3.5 rounded-card border border-line bg-surface-2 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2.5">
        <h2 className="text-lg font-bold">{m.title(formatDayMonth(event.startsAt, locale))}</h2>
        {data && <Badge variant="outline">{w.kind[data.kind]}</Badge>}
      </div>
      {day && (
        <ul className="flex flex-wrap gap-2">
          <li className={cn(CHIP, 'bg-surface')}>
            {m.feels(round(day.tempMaxC), round(day.apparentTempMaxC))}
          </li>
          <li
            className={cn(CHIP, day.uvIndexMax >= UV_ALERT ? 'border border-alert' : 'bg-surface')}
          >
            {day.uvIndexMax >= UV_ALERT && (
              <TriangleAlert aria-hidden="true" className="size-3.5 text-alert" />
            )}
            {m.uv(round(day.uvIndexMax))}
          </li>
          <li className={cn(CHIP, 'bg-surface')}>{m.wind(round(day.windSpeedMaxKmh))}</li>
          {day.seaTempC !== null && (
            <li className={cn(CHIP, 'bg-surface')}>{m.sea(round(day.seaTempC))}</li>
          )}
        </ul>
      )}
      <ol className="flex flex-col">
        {data && (
          <li className="grid grid-cols-[64px_1fr] gap-3 border-t border-line py-3">
            <span className="font-mono text-sm font-semibold text-accent">
              {data.plan.arrival.time}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-[15px] font-semibold">{m.arrive}</span>
              <span className="text-[13px] text-fg-2">{data.plan.arrival.note}</span>
            </span>
          </li>
        )}
        <li className="grid grid-cols-[64px_1fr] gap-3 border-t border-line py-3">
          <span className="font-mono text-sm font-semibold text-accent">
            {formatVenueTime(event.startsAt, locale)}
          </span>
          <span className="text-[15px] font-semibold">{m.start(zone)}</span>
        </li>
      </ol>
      {data && data.plan.bring.length > 0 && (
        <p className="text-[13.5px] text-fg-2">
          <span className="font-semibold text-fg">{m.bring}: </span>
          {data.plan.bring.map((b) => b.label).join(', ')}
        </p>
      )}
      <Button variant="secondary" asChild>
        <Link to={`/e/${event.id}#weather-plan`}>{m.full}</Link>
      </Button>
    </div>
  );
}
