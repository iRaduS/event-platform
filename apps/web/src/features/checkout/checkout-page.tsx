import type { OrderResponse } from '@eps/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { useCartStore } from '@/features/cart/cart-store';
import { useEvents } from '@/features/catalog/use-events';
import { useMessages } from '@/features/i18n/use-messages';
import { PASSPORT_QUERY_KEY } from '@/features/passport/use-passport';
import { useScreenTheme } from '@/features/theme/theme-store';
import { usePurchaseStore } from '@/features/ticket/purchase-store';
import { CheckoutForm } from './checkout-form';
import { EmptyCart, HoldExpired, HoldFailed, Holding, TierSoldOut } from './checkout-states';
import { useHoldStore } from './hold-store';
import { checkoutMessages } from './messages';
import { useExpiredBand } from './use-expired-band';

/** `/checkout`: entering holds the cart for 10 minutes; the Brățara shows only the timer. */
export function CheckoutPage() {
  const m = useMessages(checkoutMessages);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const line = useCartStore((s) => s.line);
  const clearCart = useCartStore((s) => s.clear);
  const { status, hold, failure, ensure, retry, release, finish } = useHoldStore();
  const addPurchase = usePurchaseStore((s) => s.add);
  const event = useEvents().data?.items.find((e) => e.id === line?.eventId);
  const tier = event?.tiers.find((t) => t.id === line?.tierId);
  const [names, setNames] = useState<string[]>([]);
  useScreenTheme(event?.theme);

  const tierKnown = tier !== undefined;
  const drop = tier?.drop === true;
  useEffect(() => {
    if (line && tierKnown) void ensure(line, drop);
  }, [line, tierKnown, drop, ensure]);

  const holdAgain = () => {
    if (line) void retry(line, drop);
  };
  useExpiredBand(status === 'expired', holdAgain);

  const onPaid = (order: OrderResponse) => {
    if (!event || !tier) return;
    addPurchase({
      orderId: order.orderId,
      eventId: event.id,
      eventName: event.name,
      tierName: tier.name,
      tickets: order.tickets,
    });
    // Cart first: an idle hold with a cart line still set would start a new hold.
    clearCart();
    finish();
    void queryClient.invalidateQueries({ queryKey: PASSPORT_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: ['events'] });
    // One toast per order, even if the confirmation arrives twice.
    toast.success(m.paid, { id: `paid:${order.orderId}`, description: m.paidBody });
    const [first] = order.tickets;
    if (first) void navigate(`/ticket/${first.id}`);
  };

  const holderNames = Array.from({ length: line?.qty ?? 0 }, (_, i) => names[i] ?? '');
  const setName = (index: number, name: string) => {
    setNames(holderNames.with(index, name));
  };

  return (
    <section className="mx-auto flex w-full max-w-[640px] flex-col gap-5 px-5 pt-3 pb-14 md:px-10">
      {!line && <EmptyCart />}
      {line && event && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="eyebrow">{m.eyebrow(event.name)}</span>
          <Badge variant="outline" className="uppercase">
            {m.simulated}
          </Badge>
        </div>
      )}
      {line && (status === 'holding' || status === 'idle' || !tier) && status !== 'error' && (
        <Holding />
      )}
      {line && status === 'error' && (
        <HoldFailed rateLimited={failure === 'rate_limited'} onRetry={holdAgain} />
      )}
      {line && status === 'expired' && (
        <HoldExpired eventId={line.eventId} onHoldAgain={holdAgain} />
      )}
      {line && status === 'sold_out' && tier && (
        <TierSoldOut
          tierName={tier.name}
          onWaitlist={() => {
            toast.success(m.soldOut.waitToast, { description: m.soldOut.waitToastBody });
          }}
          onOther={() => {
            release();
            clearCart();
            void queryClient.invalidateQueries({ queryKey: ['events'] });
            void navigate(`/e/${line.eventId}`);
          }}
        />
      )}
      {status === 'active' && hold && tier && (
        <CheckoutForm
          hold={hold}
          tier={tier}
          names={holderNames}
          onName={setName}
          onPaid={onPaid}
        />
      )}
    </section>
  );
}
