import { Minus, Plus } from 'lucide-react';

interface QtyStepperProps {
  qty: number;
  max: number;
  groupLabel: string;
  decLabel: string;
  incLabel: string;
  onChange: (qty: number) => void;
}

/** − n +, 44 px targets; the count is announced politely. */
export function QtyStepper({
  qty,
  max,
  groupLabel,
  decLabel,
  incLabel,
  onChange,
}: QtyStepperProps) {
  return (
    <div role="group" aria-label={groupLabel} className="flex items-center gap-1">
      <button
        type="button"
        aria-label={decLabel}
        disabled={qty <= 0}
        onClick={() => {
          onChange(qty - 1);
        }}
        className="grid size-11 place-items-center rounded-full border border-line-strong text-fg disabled:opacity-40"
      >
        <Minus aria-hidden="true" className="size-4" strokeWidth={2.4} />
      </button>
      <span aria-live="polite" className="min-w-8 text-center text-[17px] font-bold tabular-nums">
        {qty}
      </span>
      <button
        type="button"
        aria-label={incLabel}
        disabled={qty >= max}
        onClick={() => {
          onChange(qty + 1);
        }}
        className="grid size-11 place-items-center rounded-full bg-accent text-on-accent disabled:opacity-40"
      >
        <Plus aria-hidden="true" className="size-4" strokeWidth={2.4} />
      </button>
    </div>
  );
}
