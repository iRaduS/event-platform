import { HOLD_MAX_QTY, type Tier, tierTarget } from '@eps/contracts';
import { Ban, Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { formatRon } from '@/shared/money/ron';
import { novaTarget } from '@/shared/nova-target';
import { eventMessages } from './messages';
import { QtyStepper } from './qty-stepper';

/** Stock is shown only when it is low, and always as the API's real count. */
const LOW_STOCK = 20;

interface TierRowProps {
  tier: Tier;
  qty: number;
  waitlisted: boolean;
  onQty: (qty: number) => void;
  onWaitlist: () => void;
}

export function TierRow({ tier, qty, waitlisted, onQty, onWaitlist }: TierRowProps) {
  const m = useMessages(eventMessages).tiers;
  const locale = useLocale();
  const soldOut = tier.available === 0;
  const selected = !soldOut && qty > 0;

  return (
    <li
      {...novaTarget(tierTarget(tier.id))}
      className={cn(
        'flex flex-col gap-3.5 rounded-2xl border p-[18px] transition-colors',
        selected ? 'border-accent bg-accent-tint' : 'border-line bg-surface-2',
      )}
    >
      <div className="flex flex-wrap justify-between gap-3.5">
        <div className="flex min-w-0 flex-[1_1_180px] flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={cn('text-[17px] font-bold', soldOut && 'text-fg-3')}>{tier.name}</h3>
            {soldOut && (
              <Badge variant="secondary" className="uppercase">
                <Ban aria-hidden="true" />
                {m.soldOut}
              </Badge>
            )}
            {tier.demo && <Badge variant="outline">{m.demo}</Badge>}
          </div>
          {!soldOut && tier.available <= LOW_STOCK && (
            <span className="text-[13px] text-fg-2">{m.left(tier.available)}</span>
          )}
        </div>
        <div className="flex flex-none flex-col items-end gap-0.5 text-right">
          <span className={cn('text-[22px] font-bold tabular-nums', soldOut && 'text-fg-3')}>
            {formatRon(tier.totalCents, locale)}
          </span>
          <span className="text-xs text-fg-2">{m.totalNote}</span>
          <span className="text-[12.5px] text-fg-2">{m.instalments}</span>
        </div>
      </div>
      {soldOut ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[13px] text-fg-2">{waitlisted ? m.waitedNote : m.waitNote}</span>
          <Button
            variant="secondary"
            size="sm"
            className="border-fg"
            disabled={waitlisted}
            onClick={onWaitlist}
          >
            {waitlisted && <Check aria-hidden="true" />}
            {waitlisted ? m.waitlisted : m.waitlist}
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] text-fg-2">{qty > 0 ? m.picked(qty) : m.pick}</span>
          <QtyStepper
            qty={qty}
            max={Math.min(HOLD_MAX_QTY, tier.available)}
            groupLabel={m.group(tier.name)}
            decLabel={m.dec(tier.name)}
            incLabel={m.inc(tier.name)}
            onChange={onQty}
          />
        </div>
      )}
    </li>
  );
}
