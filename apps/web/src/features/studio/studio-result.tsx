import type { OrganizerEventCreateResponse } from '@eps/contracts';
import { ArrowRight, Check } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateRange, placeName } from '@/features/catalog/event-format';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { moneyMessages } from '@/shared/money/messages';
import { formatRon } from '@/shared/money/ron';
import { scrollIntoViewGently } from '@/shared/scroll-into-view';
import { studioMessages } from './messages';

/** The event the API generated: what it is, its three tiers with their reasons, and its page. */
export function StudioResult({ result }: { result: OrganizerEventCreateResponse }) {
  const m = useMessages(studioMessages).result;
  const money = useMessages(moneyMessages);
  const locale = useLocale();
  const { event, tierRationales, mode } = result;
  const why = new Map(tierRationales.map((r) => [r.tierId, r.rationale]));
  const section = useRef<HTMLElement>(null);

  // A new result is what the organizer waited for: bring it into view and give it focus.
  useEffect(() => {
    if (!section.current) return;
    section.current.focus({ preventScroll: true });
    scrollIntoViewGently(section.current, 'start');
  }, [result]);

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-labelledby="studio-result"
      className="flex flex-col gap-4 rounded-card border border-line-strong bg-surface p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="studio-result" className="eyebrow">
          {m.title}
        </h2>
        <Badge variant="outline">{mode === 'demo' || event.demo ? m.demo : m.live}</Badge>
      </div>
      <div className="flex flex-col gap-1.5">
        <p translate="no" className="type-display type-h2 break-words">
          {event.name}
        </p>
        <span className="text-[15px] text-fg-2">
          {formatDateRange(event, locale)} · {placeName(event)}
        </span>
      </div>
      <p className="max-w-[64ch] text-[15px] leading-normal whitespace-pre-line text-fg-2">
        {event.description}
      </p>
      <h3 className="text-[17px] font-bold">{m.tiers}</h3>
      <ul className="flex flex-col">
        {event.tiers.map((tier) => (
          <li key={tier.id} className="flex flex-col gap-1 border-t border-line py-3">
            <span className="flex flex-wrap items-baseline justify-between gap-3">
              <span className="flex items-center gap-2 text-[15.5px] font-bold">
                {tier.name}
                {tier.demo && <Badge variant="outline">{money.demoPrice}</Badge>}
              </span>
              <span className="text-[15.5px] font-bold tabular-nums">
                {formatRon(tier.totalCents, locale)}
              </span>
            </span>
            {why.has(tier.id) && (
              <span className="text-[13.5px] leading-[1.45] text-fg-2">{why.get(tier.id)}</span>
            )}
          </li>
        ))}
      </ul>
      <span className="text-[12.5px] text-fg-2">
        {m.feesIncluded} · {money.demoRate}
      </span>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <span className="flex items-center gap-2 text-[14.5px] font-semibold">
          <Check aria-hidden="true" className="size-5 text-accent" strokeWidth={2.6} />
          {m.included}
        </span>
        <Button asChild>
          <Link to={`/e/${event.id}`}>
            {m.open}
            <ArrowRight aria-hidden="true" data-icon="inline-end" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
