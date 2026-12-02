import type {
  Locale,
  WeatherDay,
  WeatherKind,
  WeatherQuery,
  WeatherResponse,
} from '@eps/contracts';
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CatalogService } from '../catalog/catalog.service.js';
import type { Env } from '../config/env.schema.js';
import { PassportEventsService } from '../passport-events/passport-events.service.js';
import { FORECAST_HORIZON_DAYS, OpenMeteoClient } from './open-meteo.client.js';
import { addDays, datesBetween, todayAtVenue, venueDate, venueTime } from './venue-dates.js';
import { loadWeatherData, type MetricDay, type WeatherData } from './weather-data.js';
import { buildWeatherPlan } from './weather-plan.js';

function toWeatherDay(day: MetricDay): WeatherDay[] {
  const { temperature_2m_max, temperature_2m_min, apparent_temperature_max, uv_index_max } = day;
  const { wind_speed_10m_max, precipitation_probability_max } = day;
  if (
    temperature_2m_max === null ||
    temperature_2m_min === null ||
    apparent_temperature_max === null ||
    uv_index_max === null ||
    wind_speed_10m_max === null ||
    precipitation_probability_max === null
  ) {
    return [];
  }
  return [
    {
      date: day.date,
      tempMaxC: temperature_2m_max,
      tempMinC: temperature_2m_min,
      apparentTempMaxC: apparent_temperature_max,
      uvIndexMax: uv_index_max,
      windSpeedMaxKmh: wind_speed_10m_max,
      precipitationProbability: precipitation_probability_max,
      seaTempC: day.sea_surface_temperature,
      waveHeightM: day.wave_height_max,
    },
  ];
}

/**
 * An event's weather: the Open-Meteo forecast for the days within its 16-day horizon, otherwise
 * (or offline) the typical days from weather_typical.json, labelled `typical`. The plan comes
 * from weather_rules.json either way.
 */
@Injectable()
export class WeatherService implements OnModuleInit {
  private readonly logger = new Logger(WeatherService.name);
  private data: WeatherData | undefined;

  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly catalog: CatalogService,
    private readonly openMeteo: OpenMeteoClient,
    private readonly passport: PassportEventsService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.data = await loadWeatherData(this.config.get('DATA_DIR', { infer: true }));
  }

  /** The plan on the event page; opening it earns the "flight_plan" stamp. */
  async showPlan(sessionId: string, { eventId, locale }: WeatherQuery): Promise<WeatherResponse> {
    const weather = await this.forEvent(eventId, locale ?? 'ro');
    await this.passport.record(sessionId, 'flight_plan');
    return weather;
  }

  async forEvent(eventId: string, locale: Locale): Promise<WeatherResponse> {
    if (!this.data) throw new Error('WeatherService used before init');
    const event = await this.catalog.get(eventId);
    const first = venueDate(event.startsAt);
    const last = venueDate(event.endsAt);
    const forecast = await this.forecastDays(this.data, first, last);
    const kind: WeatherKind = forecast ? 'forecast' : 'typical';
    const days = forecast ?? this.typicalDays(this.data, first, last);
    const plan = buildWeatherPlan(this.data.rules, days, venueTime(event.startsAt), locale);
    return { eventId, kind, days: days.flatMap(toWeatherDay), plan };
  }

  private async forecastDays(
    data: WeatherData,
    first: string,
    last: string,
  ): Promise<MetricDay[] | undefined> {
    const today = todayAtVenue();
    const horizon = addDays(today, FORECAST_HORIZON_DAYS - 1);
    if (first > horizon || last < today) return undefined;
    try {
      const from = first > today ? first : today;
      const days = await this.openMeteo.daily(data.venue, from, last < horizon ? last : horizon);
      return days.length > 0 ? days : undefined;
    } catch (error) {
      this.logger.warn(`Open-Meteo unavailable, using typical days: ${String(error)}`);
      return undefined;
    }
  }

  /** Days outside the typical season (late June to early September) have no entry. */
  private typicalDays(data: WeatherData, first: string, last: string): MetricDay[] {
    return datesBetween(first, last).flatMap((date) => {
      const metrics = data.typical.get(date.slice(5));
      return metrics ? [{ date, ...metrics }] : [];
    });
  }
}
