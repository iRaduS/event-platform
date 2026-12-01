import { useMessages } from '@/features/i18n/use-messages';
import { useClock } from '@/shared/use-clock';
import { ticketMessages } from './messages';

/** Unit, its length in seconds, and the next unit up that it rolls over into. */
const UNITS = [
  ['days', 86_400, Number.POSITIVE_INFINITY],
  ['hours', 3_600, 86_400],
  ['minutes', 60, 3_600],
  ['seconds', 1, 60],
] as const;

/** Days, hours, minutes and seconds to the event's start, from the server's `startsAt`. */
export function TicketCountdown({ startsAt }: { startsAt: string }) {
  const m = useMessages(ticketMessages);
  const now = useClock(true);
  const left = Math.max(0, Math.floor((Date.parse(startsAt) - now) / 1000));
  const parts = UNITS.map(([unit, seconds, rollover]) => ({
    unit,
    value: Math.floor((left % rollover) / seconds),
  }));

  return (
    <div className="flex flex-col gap-3 rounded-card border border-line bg-surface-2 p-5">
      <span className="eyebrow">{m.countdown}</span>
      {parts.every((p) => p.value === 0) ? (
        <p className="text-lg font-bold">{m.started}</p>
      ) : (
        <div role="timer" aria-label={m.countdownLabel} className="grid grid-cols-4 gap-2">
          {parts.map(({ unit, value }) => (
            <div
              key={unit}
              className="flex flex-col items-center gap-1 rounded-[14px] bg-surface px-1 py-3"
            >
              <span className="font-display text-[clamp(28px,8vw,46px)] leading-none font-(--display-weight) text-accent tabular-nums">
                {value}
              </span>
              <span className="text-xs text-fg-2">{m.units[unit]}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
