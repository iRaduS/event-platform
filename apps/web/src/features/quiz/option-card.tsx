import { cva } from 'class-variance-authority';
import { Check } from 'lucide-react';
import { ToggleGroupItem } from '@/components/ui/toggle-group';

/** Answer cards from the design: taller for fewer, richer options. */
const optionCard = cva(
  'group/option relative h-auto w-full flex-col items-start justify-end gap-1 rounded-card border border-line bg-surface px-5 py-[18px] text-left whitespace-normal text-fg transition-colors hover:border-accent hover:bg-surface data-[state=on]:border-2 data-[state=on]:border-accent data-[state=on]:bg-accent-tint aria-pressed:bg-accent-tint',
  {
    variants: {
      height: { tall: 'min-h-[132px]', medium: 'min-h-28', short: 'min-h-24' },
    },
  },
);

interface OptionCardProps {
  value: string;
  label: string;
  hint: string;
  height: 'tall' | 'medium' | 'short';
}

export function OptionCard({ value, label, hint, height }: OptionCardProps) {
  return (
    <ToggleGroupItem value={value} className={optionCard({ height })}>
      <span
        aria-hidden="true"
        className="absolute top-4 right-4 grid size-[26px] place-items-center rounded-full border-2 border-fg-3 text-on-accent group-data-[state=on]/option:border-accent group-data-[state=on]/option:bg-accent"
      >
        <Check className="hidden size-3.5 group-data-[state=on]/option:block" strokeWidth={3.2} />
      </span>
      <span className="pr-9 text-[22px] font-bold tracking-[-0.01em]">{label}</span>
      {hint && <span className="text-sm font-normal text-fg-2">{hint}</span>}
    </ToggleGroupItem>
  );
}
