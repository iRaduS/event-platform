import { z } from 'zod';
import { dateSchema, idSchema, localeSchema } from './common.js';

/** `typical` is shown as "tipic pentru perioadă", never as a forecast. */
export const weatherKindSchema = z.enum(['forecast', 'typical']);

export const weatherDaySchema = z.object({
  date: dateSchema,
  tempMaxC: z.number(),
  tempMinC: z.number(),
  apparentTempMaxC: z.number(),
  uvIndexMax: z.number().nonnegative(),
  windSpeedMaxKmh: z.number().nonnegative(),
  precipitationProbability: z.number().min(0).max(100),
  /** Null when the source has no marine data for the day. */
  seaTempC: z.number().nullable(),
  waveHeightM: z.number().nonnegative().nullable(),
});

/** One kind per rule in `weather_rules.json`. */
export const weatherAlertKindSchema = z.enum(['uv', 'heat', 'wind', 'cold_night', 'sea']);

export const weatherAlertSeveritySchema = z.enum(['info', 'warning', 'danger']);

export const weatherAlertSchema = z.object({
  kind: weatherAlertKindSchema,
  severity: weatherAlertSeveritySchema,
  message: z.string().min(1),
  action: z.string().min(1),
  /** The day the alert applies to; null when it covers the whole event. */
  date: dateSchema.nullable(),
});

export const bringItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
});

export const weatherPlanSchema = z.object({
  bring: z.array(bringItemSchema),
  arrival: z.object({
    /** Local time at the venue, HH:MM. */
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    note: z.string(),
  }),
  alerts: z.array(weatherAlertSchema),
});

export const weatherQuerySchema = z.object({
  eventId: idSchema,
  /** Language of the plan's labels and messages; `ro` when absent. */
  locale: localeSchema.optional(),
});

export const weatherResponseSchema = z.object({
  eventId: idSchema,
  kind: weatherKindSchema,
  days: z.array(weatherDaySchema),
  plan: weatherPlanSchema,
});

export type WeatherKind = z.infer<typeof weatherKindSchema>;
export type WeatherDay = z.infer<typeof weatherDaySchema>;
export type WeatherAlertKind = z.infer<typeof weatherAlertKindSchema>;
export type WeatherAlertSeverity = z.infer<typeof weatherAlertSeveritySchema>;
export type WeatherAlert = z.infer<typeof weatherAlertSchema>;
export type BringItem = z.infer<typeof bringItemSchema>;
export type WeatherPlan = z.infer<typeof weatherPlanSchema>;
export type WeatherQuery = z.infer<typeof weatherQuerySchema>;
export type WeatherResponse = z.infer<typeof weatherResponseSchema>;
