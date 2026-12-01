import { useMessages } from '@/features/i18n/use-messages';
import { useLocale } from '@/features/i18n/locale-store';
import { moneyMessages } from './messages';
import { formatRon } from './ron';

interface PriceTagProps {
  /** Total in EUR cents: ticket plus fees, the only price the UI shows. */
  totalCents: number;
  /** The tier's price is synthetic (`tier.demo`). */
  demo: boolean;
  /** Cheapest of several tiers. */
  from?: boolean;
}

/** A total in RON with its labels: per person with fees, demo rate, demo price. */
export function PriceTag({ totalCents, demo, from = false }: PriceTagProps) {
  const m = useMessages(moneyMessages);
  const price = formatRon(totalCents, useLocale());
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[22px] font-bold tabular-nums">{from ? m.from(price) : price}</span>
      <span className="text-xs text-fg-2">{m.perPerson}</span>
      <span className="text-xs text-fg-3">
        {demo ? `${m.demoPrice} · ${m.demoRate}` : m.demoRate}
      </span>
    </div>
  );
}
