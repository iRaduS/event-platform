import { cn } from '@/lib/utils';
import { type BandContent, DEFAULT_ICONS, isAlertish } from './band-content';
import type { Viewport } from './layout';

const WAVE_BARS = [0.45, 0.8, 0.6, 1, 0.5, 0.75, 0.35];

function ListeningWave() {
  return (
    <span aria-hidden="true" className="inline-flex h-[18px] shrink-0 items-center gap-0.5 pr-1">
      {WAVE_BARS.map((scale, i) => (
        <span
          key={i}
          className="h-[18px] w-[3px] rounded-[2px] bg-accent motion-safe:animate-[eps-bar_0.6s_ease-in-out_infinite]"
          style={{
            transform: `scaleY(${scale})`,
            animationDuration: `${0.6 + (i % 3) * 0.17}s`,
            animationDelay: `${i * 0.07}s`,
          }}
        />
      ))}
    </span>
  );
}

interface BandActivityProps {
  viewport: Viewport;
  content: BandContent;
}

/** One live row: icon, two lines (stacked on the phone, inline on the laptop). */
export function BandActivity({ viewport, content }: BandActivityProps) {
  const Icon = content.icon ?? DEFAULT_ICONS[content.kind];
  const phone = viewport === 'phone';
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      {Icon && (
        <Icon
          aria-hidden="true"
          className={cn('size-4 shrink-0', isAlertish(content) ? 'text-alert' : 'text-accent')}
          strokeWidth={2.2}
        />
      )}
      <span
        className={cn(
          'flex min-w-0 flex-1 leading-[1.2]',
          phone ? 'flex-col items-start gap-px' : 'flex-row items-baseline gap-2',
        )}
      >
        <span
          className={cn(
            'max-w-full min-w-0 truncate text-sm font-bold text-fg tabular-nums',
            !phone && 'shrink-0',
          )}
        >
          {content.line1}
        </span>
        {content.line2 && (
          <span className="truncate text-[12.5px] font-medium text-fg-2 tabular-nums">
            {phone ? content.line2 : `· ${content.line2}`}
          </span>
        )}
      </span>
      {content.kind === 'nova' && content.avatarState === 'listening' && <ListeningWave />}
    </span>
  );
}
