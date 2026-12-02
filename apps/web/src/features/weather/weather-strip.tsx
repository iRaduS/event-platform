import type { WeatherDay } from '@eps/contracts';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { cn } from '@/lib/utils';
import { DayIcon } from './day-icon';
import { weatherMessages } from './messages';
import { shortDay, UV_ALERT } from './weather-format';

interface WeatherStripProps {
  days: WeatherDay[];
  selected: number;
  onSelect: (index: number) => void;
}

/** One tile per festival day; picking a tile opens its day card. */
export function WeatherStrip({ days, selected, onSelect }: WeatherStripProps) {
  const m = useMessages(weatherMessages);
  const locale = useLocale();
  return (
    <div
      role="group"
      aria-label={m.days}
      className="-m-1.5 grid auto-cols-[minmax(64px,1fr)] grid-flow-col gap-1.5 overflow-x-auto p-1.5"
    >
      {days.map((day, i) => {
        const on = i === selected;
        return (
          <button
            key={day.date}
            type="button"
            aria-pressed={on}
            onClick={() => {
              onSelect(i);
            }}
            className={cn(
              'flex min-h-11 flex-col items-center gap-1.5 rounded-xl border px-1 py-2.5 text-center',
              on ? 'border-accent bg-accent-tint' : 'border-transparent bg-surface',
            )}
          >
            <span className="text-xs font-semibold text-fg-2">{shortDay(day.date, locale)}</span>
            <DayIcon day={day} className="size-[22px]" strokeWidth={1.8} />
            <span className="text-[17px] font-bold tabular-nums">{Math.round(day.tempMaxC)}°</span>
            <span
              className={cn(
                'text-[11.5px] font-semibold',
                day.uvIndexMax >= UV_ALERT ? 'text-alert' : 'text-fg-2',
              )}
            >
              UV {Math.round(day.uvIndexMax)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
