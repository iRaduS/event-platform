import { AGENT_STATIC_TARGETS, type CatalogEvent } from '@eps/contracts';
import { useState } from 'react';
import { toast } from 'sonner';
import { useCartStore } from '@/features/cart/cart-store';
import { useMessages } from '@/features/i18n/use-messages';
import { moneyMessages } from '@/shared/money/messages';
import { novaTarget } from '@/shared/nova-target';
import { GangInvite } from './gang-invite';
import { eventMessages } from './messages';
import { TierRow } from './tier-row';

/** "Bilete": every tier at its total price; the steppers fill the one-tier cart. */
export function TierList({ event }: { event: CatalogEvent }) {
  const m = useMessages(eventMessages).tiers;
  const money = useMessages(moneyMessages);
  const line = useCartStore((s) => s.line);
  const setLine = useCartStore((s) => s.set);
  const [waitlisted, setWaitlisted] = useState<ReadonlySet<string>>(new Set());

  // No waitlist backend: joining only confirms, and the toast says it is a demo.
  const joinWaitlist = (tierId: string) => {
    setWaitlisted((current) => new Set(current).add(tierId));
    toast.success(m.waitToast, { description: m.waitToastBody });
  };

  return (
    <section
      id={AGENT_STATIC_TARGETS.tiers}
      {...novaTarget(AGENT_STATIC_TARGETS.tiers)}
      className="flex scroll-mt-24 flex-col gap-3 rounded-card"
    >
      <div className="flex flex-col gap-1">
        <h2 className="type-display type-h2">{m.title}</h2>
        <p className="text-sm text-fg-2">{m.sub}</p>
        <p className="text-xs text-fg-3">{money.demoRate}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {event.tiers.map((tier) => (
          <TierRow
            key={tier.id}
            tier={tier}
            qty={line?.tierId === tier.id ? line.qty : 0}
            waitlisted={waitlisted.has(tier.id)}
            onQty={(qty) => {
              setLine({ eventId: event.id, tierId: tier.id, qty });
            }}
            onWaitlist={() => {
              joinWaitlist(tier.id);
            }}
          />
        ))}
      </ul>
      <GangInvite eventId={event.id} />
    </section>
  );
}
