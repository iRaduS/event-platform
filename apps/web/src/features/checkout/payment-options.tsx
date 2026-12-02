import {
  type PaymentMethod,
  paymentMethodSchema,
  type PaymentPlan,
  paymentPlanSchema,
} from '@eps/contracts';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMessages } from '@/features/i18n/use-messages';
import { checkoutMessages } from './messages';

const PLAN_ITEM =
  'min-h-12 flex-1 rounded-full text-[15px] font-bold text-fg data-[state=on]:bg-accent data-[state=on]:text-on-accent';

const METHOD_ITEM =
  'min-h-[58px] w-full justify-start gap-3 rounded-[14px] border border-line-strong bg-surface-2 px-4 text-base font-bold text-fg data-[state=on]:border-2 data-[state=on]:border-accent data-[state=on]:bg-accent-tint';

export const METHODS_ID = 'payment-methods';

interface PaymentOptionsProps {
  plan: PaymentPlan;
  method: PaymentMethod;
  onPlan: (plan: PaymentPlan) => void;
  onMethod: (method: PaymentMethod) => void;
}

/** "Integral" or "10 lei acum + rate", then a simulated wallet or card. */
export function PaymentOptions({ plan, method, onPlan, onMethod }: PaymentOptionsProps) {
  const m = useMessages(checkoutMessages);
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <span id="pay-plan-label" className="text-[19px] font-bold">
          {m.plan.label}
        </span>
        <ToggleGroup
          type="single"
          value={plan}
          aria-labelledby="pay-plan-label"
          onValueChange={(value) => {
            const parsed = paymentPlanSchema.safeParse(value);
            if (parsed.success) onPlan(parsed.data);
          }}
          className="grid w-full grid-cols-2 gap-0 rounded-full border border-line bg-surface p-1"
        >
          <ToggleGroupItem value="full" className={PLAN_ITEM}>
            {m.plan.full}
          </ToggleGroupItem>
          <ToggleGroupItem value="instalments" className={PLAN_ITEM}>
            {m.plan.instalments}
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="flex flex-col gap-2">
        <ToggleGroup
          id={METHODS_ID}
          type="single"
          orientation="vertical"
          value={method}
          aria-label={m.methods.label}
          onValueChange={(value) => {
            const parsed = paymentMethodSchema.safeParse(value);
            if (parsed.success) onMethod(parsed.data);
          }}
          className="w-full gap-2"
        >
          {paymentMethodSchema.options.map((option) => (
            <ToggleGroupItem key={option} value={option} className={METHOD_ITEM}>
              <span
                aria-hidden="true"
                className="grid size-[22px] place-items-center rounded-full border-2 border-current"
              >
                {option === method && <span className="size-2.5 rounded-full bg-accent" />}
              </span>
              {m.methods[option]}
              <span className="ml-auto text-[12.5px] font-medium text-fg-2">{m.methods.note}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p className="text-[13px] text-fg-2">{m.methods.warning}</p>
      </div>
    </>
  );
}
