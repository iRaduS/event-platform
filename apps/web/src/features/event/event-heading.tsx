import type { CatalogEvent } from '@eps/contracts';
import { CalendarDays, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { dayCount, formatDateRange, placeName } from '@/features/catalog/event-format';
import { catalogMessages } from '@/features/catalog/messages';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { eventMessages } from './messages';

/** Kind, name, dates and place; then the description and the announced line-up only. */
export function EventHeading({ event }: { event: CatalogEvent }) {
  const c = useMessages(catalogMessages);
  const m = useMessages(eventMessages);
  const locale = useLocale();
  const eyebrow = event.kind === 'festival' ? c.festival(dayCount(event)) : c.experience;

  return (
    <div className="flex flex-col gap-3">
      <span className="eyebrow">
        {eyebrow}
        {event.demo && (
          <Badge variant="outline" className="ml-2 align-middle normal-case">
            {c.demo}
          </Badge>
        )}
      </span>
      <h1 translate="no" className="type-display type-h1">
        {event.name}
      </h1>
      <div className="flex flex-wrap gap-x-[18px] gap-y-2 text-[15px] text-fg-2">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays aria-hidden="true" className="size-4" />
          {formatDateRange(event, locale)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MapPin aria-hidden="true" className="size-4" />
          {placeName(event)}
        </span>
      </div>
      <p className="mt-2 max-w-[60ch] text-[17px] leading-[1.55]">{event.description}</p>
      <div className="flex flex-col gap-2.5">
        <span className="text-xs font-bold tracking-[0.08em] text-fg-2 uppercase">{m.lineup}</span>
        <ul className="flex flex-wrap gap-2">
          {(event.artists.length > 0 ? event.artists : [m.lineupTba]).map((name) => (
            <li
              key={name}
              translate="no"
              className="inline-flex min-h-10 items-center rounded-full border border-line-strong bg-surface px-4 text-[15px] font-bold"
            >
              {name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
