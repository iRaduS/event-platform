import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { datesBetween } from './venue-dates.js';
import type { MetricDay, WeatherData } from './weather-data.js';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const MARINE_URL = 'https://marine-api.open-meteo.com/v1/marine';
const DAILY = [
  'temperature_2m_max',
  'temperature_2m_min',
  'apparent_temperature_max',
  'uv_index_max',
  'wind_speed_10m_max',
  'precipitation_probability_max',
] as const;

/** Open-Meteo's own horizon: today plus 15 days. */
export const FORECAST_HORIZON_DAYS = 16;
const CACHE_MS = 30 * 60_000;
/** Short, so a slow or absent network falls back to the typical days quickly. */
const FETCH_TIMEOUT_MS = 2_500;

const values = z.array(z.number().nullable());
const forecastSchema = z.object({
  daily: z
    .object({ time: z.array(z.string()) })
    .extend(
      Object.fromEntries(DAILY.map((metric) => [metric, values])) as Record<
        (typeof DAILY)[number],
        typeof values
      >,
    ),
});
const marineSchema = z.object({
  daily: z.object({ time: z.array(z.string()), wave_height_max: values }),
  hourly: z.object({ time: z.array(z.string()), sea_surface_temperature: values }),
});

type Venue = WeatherData['venue'];

async function getJson<T>(url: string, params: Record<string, string>, schema: z.ZodType<T>) {
  const response = await fetch(`${url}?${new URLSearchParams(params).toString()}`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
  return schema.parse(await response.json());
}

/** The day's warmest hourly sea temperature, or null without marine data. */
function seaByDate(marine: z.infer<typeof marineSchema> | undefined): Map<string, number> {
  const byDate = new Map<string, number>();
  marine?.hourly.time.forEach((time, i) => {
    const value = marine.hourly.sea_surface_temperature[i];
    const date = time.slice(0, 10);
    if (value != null) byDate.set(date, Math.max(value, byDate.get(date) ?? -Infinity));
  });
  return byDate;
}

/** Daily forecast at the venue, cached 30 minutes per date range. Marine data is optional. */
@Injectable()
export class OpenMeteoClient {
  private readonly cache = new Map<string, { expires: number; days: Promise<MetricDay[]> }>();

  daily(venue: Venue, first: string, last: string): Promise<MetricDay[]> {
    const key = `${first}/${last}`;
    const now = Date.now();
    const cached = this.cache.get(key);
    if (cached && cached.expires > now) return cached.days;
    for (const [stale, entry] of this.cache) if (entry.expires <= now) this.cache.delete(stale);
    const days = this.fetchDays(venue, first, last);
    this.cache.set(key, { expires: now + CACHE_MS, days });
    days.catch(() => this.cache.delete(key));
    return days;
  }

  private async fetchDays(venue: Venue, first: string, last: string): Promise<MetricDay[]> {
    const params = {
      latitude: String(venue.lat),
      longitude: String(venue.lon),
      timezone: venue.timezone,
      start_date: first,
      end_date: last,
    };
    const [forecast, marine] = await Promise.allSettled([
      getJson(FORECAST_URL, { ...params, daily: DAILY.join(',') }, forecastSchema),
      getJson(
        MARINE_URL,
        { ...params, daily: 'wave_height_max', hourly: 'sea_surface_temperature' },
        marineSchema,
      ),
    ]);
    if (forecast.status === 'rejected') throw forecast.reason;
    const { daily } = forecast.value;
    const marineData = marine.status === 'fulfilled' ? marine.value : undefined;
    const sea = seaByDate(marineData);
    const waves = new Map(
      marineData?.daily.time.map((d, i) => [d, marineData.daily.wave_height_max[i]]),
    );
    const wanted = new Set(datesBetween(first, last));
    return daily.time.flatMap((date, i) => {
      if (!wanted.has(date)) return [];
      const metric = (name: (typeof DAILY)[number]) => daily[name][i] ?? null;
      return [
        {
          date,
          temperature_2m_max: metric('temperature_2m_max'),
          temperature_2m_min: metric('temperature_2m_min'),
          apparent_temperature_max: metric('apparent_temperature_max'),
          uv_index_max: metric('uv_index_max'),
          wind_speed_10m_max: metric('wind_speed_10m_max'),
          precipitation_probability_max: metric('precipitation_probability_max'),
          sea_surface_temperature: sea.get(date) ?? null,
          wave_height_max: waves.get(date) ?? null,
        },
      ];
    });
  }
}
