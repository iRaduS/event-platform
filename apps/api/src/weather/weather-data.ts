import { localeSchema, weatherAlertSeveritySchema } from '@eps/contracts';
import { z } from 'zod';
import { readDataFile } from '../data-files/read-data-file.js';

const copySchema = z.record(localeSchema, z.string().min(1));

/** The metrics the rules test, named as Open-Meteo names them. */
export const WEATHER_METRICS = [
  'temperature_2m_max',
  'temperature_2m_min',
  'apparent_temperature_max',
  'uv_index_max',
  'wind_speed_10m_max',
  'precipitation_probability_max',
  'sea_surface_temperature',
  'wave_height_max',
] as const;

export type WeatherMetric = (typeof WEATHER_METRICS)[number];

/** One day in Open-Meteo's terms; null where the source has no value. */
export type MetricDay = { date: string } & Record<WeatherMetric, number | null>;

const ruleSchema = z.object({
  id: z.string().min(1),
  severity: weatherAlertSeveritySchema,
  message: copySchema,
  condition: z.object({
    all: z.array(
      z.object({
        metric: z.enum(WEATHER_METRICS),
        op: z.enum(['>=', '>', '<=', '<']),
        value: z.number(),
      }),
    ),
  }),
  action: z.object({
    arrival: z.object({ after: z.string().regex(/^\d{2}:\d{2}$/) }).nullable(),
    pack: z.array(z.object({ id: z.string().min(1), label: copySchema })),
  }),
});

export type WeatherRule = z.infer<typeof ruleSchema>;

const typicalSchema = z.object({
  days: z.array(
    z
      .object({ month_day: z.string().regex(/^\d{2}-\d{2}$/) })
      .extend(
        Object.fromEntries(WEATHER_METRICS.map((metric) => [metric, z.number()])) as Record<
          WeatherMetric,
          z.ZodNumber
        >,
      ),
  ),
});

const venueSchema = z.object({
  venue: z.object({ lat: z.number(), lon: z.number(), timezone: z.string().min(1) }),
});

export interface WeatherData {
  rules: WeatherRule[];
  /** Typical days by `MM-DD`. */
  typical: Map<string, Record<WeatherMetric, number>>;
  venue: z.infer<typeof venueSchema>['venue'];
}

export async function loadWeatherData(dataDir: string): Promise<WeatherData> {
  const [rules, typical, { venue }] = await Promise.all([
    readDataFile(dataDir, 'generated/weather_rules.json', z.array(ruleSchema)),
    readDataFile(dataDir, 'generated/weather_typical.json', typicalSchema),
    readDataFile(dataDir, 'seed_facts.json', venueSchema),
  ]);
  const days = typical.days.map(({ month_day, ...metrics }) => [month_day, metrics] as const);
  return { rules, typical: new Map(days), venue };
}
