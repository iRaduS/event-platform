import { AGENT_STATIC_TARGETS, type CatalogEvent } from '@eps/contracts';
import { TrendingUp } from 'lucide-react';
import { formatDayMonth } from '@/features/catalog/event-format';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { moneyMessages } from '@/shared/money/messages';
import { formatRon } from '@/shared/money/ron';
import { novaTarget } from '@/shared/nova-target';
import { useClock } from '@/shared/use-clock';
import { eventMessages } from './messages';
import { ladderGeometry, priceLadderFor } from './price-ladder-model';

interface Step {
  label: string;
  price: string;
  when: string;
  current: boolean;
}

/** Today's total and the announced next one, from `priceRisesAt` and `nextPriceCents`. */
export function PriceLadder({ event }: { event: CatalogEvent }) {
  const m = useMessages(eventMessages).ladder;
  const money = useMessages(moneyMessages);
  const locale = useLocale();
  const ladder = priceLadderFor(event, useClock(false));
  if (!ladder) return null;

  const { tier, nextTotalCents, risesAt } = ladder;
  const date = risesAt ? formatDayMonth(risesAt, locale) : null;
  const steps: Step[] = [
    {
      label: m.now,
      price: formatRon(tier.totalCents, locale),
      when: date ? m.until(date) : m.noRise,
      current: true,
    },
  ];
  if (date && nextTotalCents !== null) {
    steps.push({
      label: m.from(date),
      price: formatRon(nextTotalCents, locale),
      when: m.fromWhen,
      current: false,
    });
  }
  const geo = ladderGeometry([tier.totalCents, ...(nextTotalCents ? [nextTotalCents] : [])]);
  const aria = steps.map((s) => `${s.label} ${s.price}${s.current ? ` ${m.current}` : ''}`);

  return (
    <section
      id={AGENT_STATIC_TARGETS.priceLadder}
      {...novaTarget(AGENT_STATIC_TARGETS.priceLadder)}
      className="flex flex-col gap-4 rounded-card border border-line bg-surface-2 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="eyebrow">{m.eyebrow}</span>
          <h2 className="text-[17px] font-bold">{tier.name}</h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-3 py-1.5 text-[13px] font-semibold">
          <TrendingUp aria-hidden="true" className="size-3.5" strokeWidth={2.2} />
          {date ? m.rises(date) : m.noRise}
        </span>
      </div>
      <div role="img" aria-label={m.aria(aria.join(', '))} className="relative mt-1.5 h-[150px]">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 size-full overflow-visible"
        >
          <path d={geo.area} fill="var(--accent-tint)" />
          <path
            d={geo.past}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
          />
          {geo.future && (
            <path
              d={geo.future}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeDasharray="5 5"
              vectorEffect="non-scaling-stroke"
              opacity=".75"
            />
          )}
        </svg>
        <span
          className="type-button absolute rounded-full bg-accent px-[11px] py-1.5 text-xs whitespace-nowrap text-on-accent"
          style={{
            left: `${geo.hereX}%`,
            top: `${geo.hereY}%`,
            transform: 'translate(-50%, calc(-100% - 10px))',
          }}
        >
          {m.here(steps[0]?.price ?? '')}
        </span>
        <span
          aria-hidden="true"
          className="absolute size-2.5 -translate-1/2 rounded-full border-2 border-bg bg-accent"
          style={{ left: `${geo.hereX}%`, top: `${geo.hereY}%` }}
        />
      </div>
      <ol className="grid auto-cols-fr grid-flow-col gap-1.5">
        {steps.map((s) => (
          <li
            key={s.label}
            className={cn(
              'flex flex-col gap-0.5 border-t-2 pt-2.5',
              s.current ? 'border-accent' : 'border-dashed border-line-strong',
            )}
          >
            <span
              className={cn(
                'text-[11px] font-bold tracking-[0.06em] uppercase',
                s.current ? 'text-accent' : 'text-fg-3',
              )}
            >
              {s.label}
            </span>
            <span className="text-[15px] font-bold tabular-nums">{s.price}</span>
            <span className="text-[11.5px] text-fg-3">{s.when}</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-fg-3">{money.demoRate}</p>
    </section>
  );
}
