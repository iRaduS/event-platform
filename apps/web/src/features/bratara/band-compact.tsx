import { ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Viewport } from './layout';

interface BandCompactProps {
  viewport: Viewport;
  levelName: string;
  stamps: number;
  cart: number;
}

/** At rest: level name (laptop), five stamp dots and the cart count. */
export function BandCompact({ viewport, levelName, stamps, cart }: BandCompactProps) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5">
      {viewport === 'laptop' && (
        <span className="text-xs font-bold tracking-[0.06em] whitespace-nowrap text-fg uppercase">
          {levelName}
        </span>
      )}
      <span aria-hidden="true" className="flex items-center gap-[3px]">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn(
              'size-[7px] rounded-full border-[1.5px]',
              i < stamps ? 'border-fg bg-fg' : 'border-fg-3 bg-transparent',
            )}
          />
        ))}
      </span>
      <span
        aria-hidden="true"
        className="ml-auto inline-flex items-center gap-[3px] text-xs font-bold text-fg tabular-nums"
      >
        <ShoppingBag className="size-[13px]" strokeWidth={2.2} />
        {cart}
      </span>
    </span>
  );
}
