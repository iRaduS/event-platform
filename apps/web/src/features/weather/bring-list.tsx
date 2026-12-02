import type { BringItem } from '@eps/contracts';
import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { weatherMessages } from './messages';

/** "Ce iei cu tine": what the rules say to pack, ticked off as it goes in the bag. */
export function BringList({ items }: { items: BringItem[] }) {
  const m = useMessages(weatherMessages);
  const [packed, setPacked] = useState<ReadonlySet<string>>(new Set());
  if (items.length === 0) return null;

  const toggle = (id: string, on: boolean) => {
    setPacked((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-baseline justify-between gap-2.5">
        <h3 className="text-lg font-bold">{m.bring}</h3>
        <span aria-live="polite" className="text-[13px] text-fg-2">
          {m.packed(packed.size, items.length)}
        </span>
      </div>
      <ul>
        {items.map((item) => {
          const on = packed.has(item.id);
          return (
            <li key={item.id} className="border-t border-line">
              <label className="flex min-h-12 cursor-pointer items-center gap-3">
                <Checkbox
                  checked={on}
                  onCheckedChange={(checked) => {
                    toggle(item.id, checked === true);
                  }}
                  className="size-[22px]"
                />
                <span className={cn('text-[15px]', on && 'text-fg-3 line-through')}>
                  {item.label}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
