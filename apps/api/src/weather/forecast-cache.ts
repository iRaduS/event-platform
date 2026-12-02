import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { SharedStore } from '../shared-state/shared-store.js';
import { type MetricDay, WEATHER_METRICS, type WeatherMetric } from './weather-data.js';

const TTL_MS = 30 * 60_000;

const metric = z.number().nullable();
const metricDaysSchema = z.array(
  z
    .object({ date: z.string() })
    .extend(
      Object.fromEntries(WEATHER_METRICS.map((name) => [name, metric])) as Record<
        WeatherMetric,
        typeof metric
      >,
    ),
);

/**
 * Forecast days by date range for 30 minutes, on the shared store, so the instances ask
 * Open-Meteo once between them. Concurrent misses in one process share a fetch; a failed fetch
 * is not kept. When the store errs, Open-Meteo is asked as if nothing were cached.
 */
@Injectable()
export class ForecastCache {
  private readonly fetching = new Map<string, Promise<MetricDay[]>>();

  constructor(private readonly store: SharedStore) {}

  async through(range: string, fetch: () => Promise<MetricDay[]>): Promise<MetricDay[]> {
    const key = `weather:${range}`;
    const cached = await this.store.get(key).catch(() => null);
    if (cached !== null) return metricDaysSchema.parse(JSON.parse(cached));
    let days = this.fetching.get(key);
    if (!days) {
      days = fetch().finally(() => {
        this.fetching.delete(key);
      });
      this.fetching.set(key, days);
    }
    const fetched = await days;
    await this.store.set(key, JSON.stringify(fetched), TTL_MS).catch(() => undefined);
    return fetched;
  }
}
