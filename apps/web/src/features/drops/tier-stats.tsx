import type { DropTierStats } from '@eps/contracts';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { numberFormatter } from '@/features/i18n/formatters';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { dropLabMessages } from './messages';
import { StatTile } from './stat-tile';

/** One drop tier: the oversold count leads, then capacity, stock, holds and sales. */
export function TierStats({ tier, eventName }: { tier: DropTierStats; eventName: string }) {
  const m = useMessages(dropLabMessages);
  const locale = useLocale();
  const ok = tier.oversold === 0;
  const Icon = ok ? CircleCheck : CircleAlert;

  return (
    <section
      aria-labelledby={`drop-${tier.tierId}`}
      className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5 md:p-6"
    >
      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-semibold text-fg-2">{m.tier(eventName)}</span>
        <h2 id={`drop-${tier.tierId}`} className="text-xl font-bold">
          {tier.name}
        </h2>
      </div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold text-fg-2">{m.oversold}</span>
          <span className="type-display text-[56px] leading-none tabular-nums">
            {numberFormatter(locale).format(tier.oversold)}
          </span>
        </div>
        <span
          className={cn(
            'flex items-center gap-2 pb-1.5 text-[15px] font-semibold',
            !ok && 'text-danger',
          )}
        >
          <Icon aria-hidden="true" className="size-5" strokeWidth={2.4} />
          {ok ? m.oversoldOk : m.oversoldBad}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <StatTile label={m.counts.capacity} value={tier.capacity} />
        <StatTile label={m.counts.available} value={tier.available} />
        <StatTile label={m.counts.held} value={tier.heldTickets} />
        <StatTile label={m.counts.sold} value={tier.soldTickets} />
      </dl>
    </section>
  );
}
