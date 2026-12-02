import { CircleAlert } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useMessages } from '@/features/i18n/use-messages';
import { holderInputId } from './holder-input-id';
import { checkoutMessages } from './messages';

interface HoldersFieldsetProps {
  names: string[];
  tierName: string;
  /** Index of the first empty name after a pay attempt, or -1. */
  missing: number;
  onChange: (index: number, name: string) => void;
}

/** One named ticket per person, as the order needs one holder per ticket. */
export function HoldersFieldset({ names, tierName, missing, onChange }: HoldersFieldsetProps) {
  const m = useMessages(checkoutMessages).holders;
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-1 text-[19px] font-bold">{m.title}</legend>
      <p className="-mt-1 text-[13.5px] text-fg-2">{m.sub}</p>
      {names.map((name, i) => {
        const invalid = i === missing;
        const errorId = `${holderInputId(i)}-error`;
        return (
          <div key={i} className="flex flex-col gap-1.5">
            <label htmlFor={holderInputId(i)} className="text-[13px] font-semibold text-fg-2">
              {m.label(i + 1, tierName)}
            </label>
            <Input
              id={holderInputId(i)}
              value={name}
              autoComplete={i === 0 ? 'name' : 'off'}
              placeholder={m.placeholder}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? errorId : undefined}
              onChange={(e) => {
                onChange(i, e.target.value);
              }}
              className="min-h-[50px] rounded-[14px] border-[1.5px] bg-surface-2 px-4 text-base md:text-base"
            />
            {invalid && (
              <span
                id={errorId}
                role="alert"
                className="flex items-center gap-1.5 text-[13.5px] font-semibold text-danger"
              >
                <CircleAlert aria-hidden="true" className="size-3.5" strokeWidth={2.4} />
                {m.missing(i + 1)}
              </span>
            )}
          </div>
        );
      })}
    </fieldset>
  );
}
