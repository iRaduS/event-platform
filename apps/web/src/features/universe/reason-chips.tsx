import type { RecoReason } from '@eps/contracts';
import { Check } from 'lucide-react';

interface ReasonChipsProps {
  heading: string;
  reasons: RecoReason[];
}

/** "De ce?": the model's reasons for the top match, as chips. */
export function ReasonChips({ heading, reasons }: ReasonChipsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="mr-1 text-sm font-bold">{heading}</h2>
      <ul className="flex flex-wrap gap-2">
        {reasons.map((reason) => (
          <li
            key={reason.code}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-accent bg-accent-tint px-3 text-[13.5px] font-semibold text-fg"
          >
            <Check aria-hidden="true" className="size-3" strokeWidth={3} />
            {reason.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
