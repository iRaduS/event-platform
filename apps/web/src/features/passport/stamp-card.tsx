import type { PassportStamp } from '@eps/contracts';
import { Check, Lock } from 'lucide-react';
import { dateFormatter } from '@/features/i18n/formatters';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { passportMessages } from './messages';
import { passportPageMessages } from './page-messages';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

interface StampCardProps {
  stamp: PassportStamp;
  /** Position in the passport, from 0. */
  index: number;
}

/** One stamp, as in the design's StampCard: inked and tilted once earned, dashed until then. */
export function StampCard({ stamp, index }: StampCardProps) {
  const p = useMessages(passportMessages);
  const m = useMessages(passportPageMessages);
  const locale = useLocale();
  const { name, desc } = p.stamps[stamp.id];
  const earned = stamp.earnedAt !== null;
  const tilt = index % 2 === 0 ? '-rotate-8' : 'rotate-6';
  const when =
    stamp.earnedAt &&
    dateFormatter(locale, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(stamp.earnedAt));

  return (
    <li
      className={cn(
        'flex flex-col items-center gap-3 rounded-card border bg-surface-2 px-3.5 py-5 text-center',
        earned ? 'border-line-strong' : 'border-dashed border-line',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'grid size-[84px] place-items-center rounded-full border-2',
          earned ? cn('border-fg', tilt) : 'border-dashed border-line-strong',
        )}
      >
        <span
          className={cn(
            'flex size-[68px] flex-col items-center justify-center gap-0.5 rounded-full border border-dashed',
            earned ? 'border-fg' : 'border-line-strong',
          )}
        >
          <span
            className={cn(
              'font-mono text-[10px] tracking-[0.14em]',
              earned ? 'text-fg-2' : 'text-fg-3',
            )}
          >
            {ROMAN[index]}
          </span>
          {earned ? (
            <Check className="size-[22px]" strokeWidth={2.4} />
          ) : (
            <Lock className="size-[18px] text-fg-3" strokeWidth={2} />
          )}
        </span>
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-[15px] font-bold">{name}</span>
        <span className="text-[12.5px] leading-[1.4] text-pretty text-fg-2">{desc}</span>
      </span>
      <span
        className={cn(
          'mt-auto text-[11px] font-bold tracking-[0.08em] uppercase',
          earned ? 'text-fg' : 'text-fg-3',
        )}
      >
        {when && stamp.earnedAt ? (
          <time dateTime={stamp.earnedAt}>{m.earnedOn(when)}</time>
        ) : (
          p.pending
        )}
      </span>
    </li>
  );
}
