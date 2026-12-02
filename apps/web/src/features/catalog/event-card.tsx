import { type CatalogEvent, eventCardTarget } from '@eps/contracts';
import { cva } from 'class-variance-authority';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { ThemeScope } from '@/features/theme/theme-scope';
import { PriceTag } from '@/shared/money/price-tag';
import { novaTarget } from '@/shared/nova-target';
import { cheapestTier, dayCount, formatDateRange, placeName } from './event-format';
import { EventCardImage } from './event-card-image';
import { catalogMessages } from './messages';

const card = cva(
  'flex size-full overflow-hidden rounded-card border border-line bg-surface-2 text-fg transition-colors hover:border-accent',
  { variants: { variant: { hero: 'flex-wrap', card: 'flex-col' } } },
);

const body = cva('flex flex-col gap-3 px-[18px] pt-[18px] pb-5', {
  variants: { variant: { hero: 'flex-[1_1_300px]', card: 'flex-1' } },
});

const title = cva('type-display', {
  variants: { variant: { hero: 'type-h2', card: 'text-[calc(var(--h3)+4px)]' } },
});

interface EventCardProps {
  event: CatalogEvent;
  variant: 'hero' | 'card';
  cta: string;
  /** Hero only, e.g. "Top potrivire". */
  badge?: string;
}

/** An event in its own theme (a Beach, Please! card stays green inside Nibiru), priced in total. */
export function EventCard({ event, variant, cta, badge }: EventCardProps) {
  const m = useMessages(catalogMessages);
  const locale = useLocale();
  const tier = cheapestTier(event);
  const eyebrow = event.kind === 'festival' ? m.festival(dayCount(event)) : m.experience;

  return (
    <ThemeScope
      theme={event.theme}
      className="h-full rounded-card bg-transparent"
      {...novaTarget(eventCardTarget(event.id))}
    >
      <Link to={`/e/${event.id}`} className={card({ variant })}>
        <EventCardImage event={event} hero={variant === 'hero'} badge={badge} />
        <div className={body({ variant })}>
          <div className="flex flex-col gap-1.5">
            <span className="eyebrow">
              {eyebrow}
              {event.demo && (
                <Badge variant="outline" className="ml-2 align-middle normal-case">
                  {m.demo}
                </Badge>
              )}
            </span>
            <span translate="no" className={title({ variant })}>
              {event.name}
            </span>
            <span className="text-sm text-fg-2">
              {formatDateRange(event, locale)} · {placeName(event)}
            </span>
          </div>
          <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
            {tier && <PriceTag totalCents={tier.totalCents} demo={tier.demo} from />}
            <span
              aria-hidden="true"
              className="type-button inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-[18px] text-(length:--btn-size) text-on-accent"
            >
              {cta}
              <ArrowRight className="size-3.5" strokeWidth={2.4} />
            </span>
          </div>
        </div>
      </Link>
    </ThemeScope>
  );
}
