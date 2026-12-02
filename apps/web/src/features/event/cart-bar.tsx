import { AGENT_STATIC_TARGETS, type CatalogEvent } from '@eps/contracts';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useCartStore } from '@/features/cart/cart-store';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { moneyMessages } from '@/shared/money/messages';
import { formatRonAmount, ronTimes } from '@/shared/money/ron';
import { novaTarget } from '@/shared/nova-target';
import { eventMessages } from './messages';

/** Sticky total for what is in the cart from this event, and the way to checkout. */
export function CartBar({ event }: { event: CatalogEvent }) {
  const m = useMessages(eventMessages).cart;
  const money = useMessages(moneyMessages);
  const locale = useLocale();
  const line = useCartStore((s) => s.line);
  const tier = line?.eventId === event.id && event.tiers.find((t) => t.id === line.tierId);
  if (!line || !tier) return null;

  return (
    <div
      {...novaTarget(AGENT_STATIC_TARGETS.cart)}
      className="sticky bottom-0 z-10 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-5 py-3 md:px-16">
        <div className="flex min-w-0 flex-col">
          <span className="text-xl font-bold tabular-nums">
            {formatRonAmount(ronTimes(tier.totalCents, line.qty), locale)}
          </span>
          <span className="truncate text-[12.5px] text-fg-2">{m.line(line.qty, tier.name)}</span>
          <span className="truncate text-[11.5px] text-fg-3">{money.demoRate}</span>
        </div>
        <Button asChild>
          <Link to="/checkout">
            {m.checkout}
            <ArrowRight aria-hidden="true" data-icon="inline-end" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
