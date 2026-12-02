import type { Hold, OrderResponse, PaymentMethod, PaymentPlan, Tier } from '@eps/contracts';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { errorCodeOf } from '@/shared/api/client';
import { formatRonAmount, INSTALMENT_DEPOSIT_RON, ronTimes } from '@/shared/money/ron';
import { holderInputId } from './holder-input-id';
import { HoldersFieldset } from './holders-fieldset';
import { useHoldStore } from './hold-store';
import { checkoutMessages } from './messages';
import { PayFailedAlert } from './pay-failed-alert';
import { METHODS_ID, PaymentOptions } from './payment-options';
import { TotalCard } from './total-card';
import { usePlaceOrder } from './use-place-order';

interface CheckoutFormProps {
  hold: Hold;
  tier: Tier;
  names: string[];
  onName: (index: number, name: string) => void;
  onPaid: (order: OrderResponse) => void;
}

/** One screen: total, holders, plan, simulated method, pay. No account. */
export function CheckoutForm({ hold, tier, names, onName, onPaid }: CheckoutFormProps) {
  const m = useMessages(checkoutMessages);
  const locale = useLocale();
  const expire = useHoldStore((s) => s.expire);
  const heldAt = useHoldStore((s) => s.heldAt);
  const [plan, setPlan] = useState<PaymentPlan>('full');
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [missing, setMissing] = useState(-1);
  const order = usePlaceOrder(onPaid);
  const code = errorCodeOf(order.error);

  useEffect(() => {
    if (code === 'hold_expired') expire();
  }, [code, expire]);

  const submit = () => {
    const empty = names.findIndex((n) => !n.trim());
    setMissing(empty);
    if (empty >= 0) {
      document.getElementById(holderInputId(empty))?.focus();
      return;
    }
    order.pay(
      {
        holdId: hold.holdId,
        holders: names.map((name) => ({ name: name.trim() })),
        paymentPlan: plan,
        paymentMethod: method,
        ...(simulateFailure && { simulateFailure }),
      },
      heldAt,
    );
  };

  const amount =
    plan === 'full'
      ? formatRonAmount(ronTimes(tier.totalCents, hold.qty), locale)
      : formatRonAmount(INSTALMENT_DEPOSIT_RON, locale);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex flex-col gap-5"
    >
      <TotalCard tier={tier} qty={hold.qty} plan={plan} />
      <HoldersFieldset names={names} tierName={tier.name} missing={missing} onChange={onName} />
      <PaymentOptions plan={plan} method={method} onPlan={setPlan} onMethod={setMethod} />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line-strong px-3.5 text-[14.5px]">
        <Checkbox
          checked={simulateFailure}
          onCheckedChange={(checked) => {
            setSimulateFailure(checked === true);
          }}
        />
        {m.demoFail}
      </label>
      {code === 'payment_failed' && (
        <PayFailedAlert
          onRetry={submit}
          onOtherMethod={() => {
            order.reset();
            document.getElementById(METHODS_ID)?.querySelector('button')?.focus();
          }}
        />
      )}
      {order.error && code !== 'payment_failed' && code !== 'hold_expired' && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {code === 'rate_limited' ? m.rateLimited : m.payError}
        </p>
      )}
      <Button type="submit" size="lg" aria-busy={order.isPending} disabled={order.isPending}>
        {order.isPending ? m.paying : m.pay(amount)}
      </Button>
      <p className="text-center text-[12.5px] leading-normal text-fg-2">{m.footer}</p>
    </form>
  );
}
