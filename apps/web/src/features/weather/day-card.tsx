import type { WeatherDay } from '@eps/contracts';
import { useLocale } from '@/features/i18n/locale-store';
import { useMessages } from '@/features/i18n/use-messages';
import { DayIcon } from './day-icon';
import { weatherMessages } from './messages';
import { longDay } from './weather-format';

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-[14px] bg-surface p-3.5">
      <span className="text-[12.5px] font-semibold text-fg-2">{label}</span>
      <span className="text-2xl font-bold tabular-nums">{value}</span>
      <span className="text-[12.5px] text-fg-2">{note}</span>
    </div>
  );
}

/** The chosen day: headline temperature, then UV, feels-like, wind and sea. */
export function DayCard({ day }: { day: WeatherDay }) {
  const m = useMessages(weatherMessages);
  const locale = useLocale();
  const r = Math.round;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <DayIcon day={day} className="size-14 shrink-0 text-accent" strokeWidth={1.6} />
        <span className="font-display text-[clamp(52px,14vw,72px)] leading-[0.9] font-(--display-weight) tabular-nums">
          {r(day.tempMaxC)}°
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="text-base font-bold first-letter:uppercase">
            {longDay(day.date, locale)}
          </span>
          <span className="text-sm text-fg-2">{m.night(r(day.tempMinC))}</span>
          <span className="text-sm text-fg-2">{m.rain(r(day.precipitationProbability))}</span>
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Stat label={m.uv} value={String(r(day.uvIndexMax))} note={m.uvLevel(day.uvIndexMax)} />
        <Stat
          label={m.feels}
          value={`${r(day.apparentTempMaxC)}°`}
          note={m.feelsLine(r(day.apparentTempMaxC))}
        />
        <Stat label={m.wind} value={`${r(day.windSpeedMaxKmh)} km/h`} note="" />
        {day.seaTempC !== null && (
          <Stat
            label={m.sea}
            value={`${r(day.seaTempC)}°`}
            note={day.waveHeightM === null ? '' : `${day.waveHeightM.toFixed(1)} m`}
          />
        )}
      </div>
    </div>
  );
}
