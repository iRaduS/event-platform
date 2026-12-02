import type { Locale, WeatherAlert, WeatherAlertKind } from '@eps/contracts';
import { type LucideIcon, MoonStar, Sun, Thermometer, Waves, Wind } from 'lucide-react';
import { dateFormatter } from '@/features/i18n/formatters';

export const ALERT_ICONS: Record<WeatherAlertKind, LucideIcon> = {
  uv: Sun,
  heat: Thermometer,
  wind: Wind,
  cold_night: MoonStar,
  sea: Waves,
};

/** UV from this index on is drawn in the theme's alert colour. */
export const UV_ALERT = 8;
/** "joi 15" for a calendar date (no time zone shift: dates are the venue's own). */
export function shortDay(date: string, locale: Locale): string {
  return dateFormatter(locale, { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

export function longDay(date: string, locale: Locale): string {
  return dateFormatter(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

const SEVERITY_RANK = { danger: 0, warning: 1, info: 2 } as const;

/** The one alert worth the Brățara: the most severe, first in rule order among equals. */
export function headlineAlert(alerts: readonly WeatherAlert[]): WeatherAlert | undefined {
  return alerts.toSorted((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity])[0];
}
