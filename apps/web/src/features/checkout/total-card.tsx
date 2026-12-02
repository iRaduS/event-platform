import type { PaymentPlan, Tier } from '@eps/contracts';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { moneyMessages } from '@/shared/money/messages';
import { formatRonAmount, INSTALMENT_DEPOSIT_RON, ronTimes } from '@/shared/money/ron';
import { checkoutMessages } from './messages';

interface TotalCardProps {
  tier: Tier;
  qty: number;
  plan: PaymentPlan;
}

/** The whole price at the top: tickets, fees, nothing added later. */
export function TotalCard({ tier, qty, plan }: TotalCardProps) {
  const m = useMessages(checkoutMessages).total;
  const money = useMessages(moneyMessages);
  const locale = useLocale();
  const total = ronTimes(tier.totalCents, qty);
  const rest = total - INSTALMENT_DEPOSIT_RON;

  return (
    <div className="flex flex-col gap-2 rounded-card border border-line-strong bg-surface p-[22px]">
      <span className="eyebrow">{m.eyebrow}</span>
      <span className="font-display text-[clamp(44px,12vw,68px)] leading-[0.92] font-(--display-weight) tracking-(--display-tracking) tabular-nums">
        {formatRonAmount(total, locale)}
      </span>
      <span className="text-[14.5px] font-semibold">{m.line(qty, tier.name)}</span>
      <span className="text-[13.5px] leading-[1.45] text-fg-2">
        {m.fees(formatRonAmount(ronTimes(tier.feeCents, qty), locale))}
      </span>
      <span className="text-xs text-fg-3">{money.demoRate}</span>
      {plan === 'instalments' && (
        <span className="mt-1 rounded-xl border border-accent bg-accent-tint px-3 py-2.5 text-sm leading-[1.45]">
          {m.instalments(
            formatRonAmount(INSTALMENT_DEPOSIT_RON, locale),
            formatRonAmount(rest, locale),
          )}
        </span>
      )}
    </div>
  );
}
