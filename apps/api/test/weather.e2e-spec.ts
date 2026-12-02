import { randomUUID } from 'node:crypto';
import { weatherResponseSchema } from '@eps/contracts';
import { and, eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { passportEvents } from '../src/database/schema/index.js';
import { insertEventSoon } from './support/catalog.js';
import { startTestApp, type TestApp } from './support/test-app.js';

const realFetch = globalThis.fetch;

/** Open-Meteo for every requested day: a hot day (feels like 34 °C) and a warm, calm sea. */
function openMeteoStub(url: URL): Response {
  const first = url.searchParams.get('start_date') ?? '';
  const last = url.searchParams.get('end_date') ?? '';
  const dates: string[] = [];
  for (let d = new Date(`${first}T00:00:00Z`); d <= new Date(`${last}T00:00:00Z`);) {
    dates.push(d.toISOString().slice(0, 10));
    d = new Date(d.getTime() + 86_400_000);
  }
  const each = (value: number) => dates.map(() => value);
  if (url.hostname.startsWith('marine')) {
    return Response.json({
      daily: { time: dates, wave_height_max: each(0.3) },
      hourly: { time: dates.map((date) => `${date}T12:00`), sea_surface_temperature: each(24) },
    });
  }
  return Response.json({
    daily: {
      time: dates,
      temperature_2m_max: each(31),
      temperature_2m_min: each(21),
      apparent_temperature_max: each(34),
      uv_index_max: each(5),
      wind_speed_10m_max: each(20),
      precipitation_probability_max: each(10),
    },
  });
}

function stubOpenMeteo(answer: (url: URL) => Response | Promise<Response>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input.toString());
    return url.hostname.endsWith('open-meteo.com') ? answer(url) : realFetch(input, init);
  });
}

describe('GET /api/weather', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await startTestApp();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  afterAll(async () => {
    await t.close();
  });

  it('answers typical days with a plan for Galaxia and earns the flight_plan stamp', async () => {
    const session = randomUUID();
    const response = await t
      .visitor(session)
      .get('/api/weather?eventId=galaxia-2027')
      .set('Accept-Language', 'en')
      .expect(200);
    const weather = weatherResponseSchema.parse(response.body);
    expect(weather.kind).toBe('typical');
    expect(weather.days.map((day) => day.date)).toEqual([
      '2027-07-15',
      '2027-07-16',
      '2027-07-17',
      '2027-07-18',
    ]);
    const uv = weather.plan.alerts.find((alert) => alert.kind === 'uv');
    expect(uv?.message.startsWith('High UV')).toBe(true);
    expect(uv).toMatchObject({ action: 'SPF 50 sunscreen, Hat or cap, Sunglasses', date: null });
    expect(weather.plan.bring.map((item) => item.id)).toContain('sunscreen');
    const stamps = await t.db
      .select()
      .from(passportEvents)
      .where(and(eq(passportEvents.sessionId, session), eq(passportEvents.kind, 'flight_plan')));
    expect(stamps).toHaveLength(1);
  });

  it('answers the Open-Meteo forecast at the venue for an event next week', async () => {
    await insertEventSoon(t.db, 'forecast-week', 7);
    const fetchSpy = stubOpenMeteo(openMeteoStub);
    const response = await t.visitor().get('/api/weather?eventId=forecast-week');
    const weather = weatherResponseSchema.parse(response.body);
    expect(weather.kind).toBe('forecast');
    expect(weather.days).toHaveLength(2);
    expect(weather.days[0]).toMatchObject({ apparentTempMaxC: 34, seaTempC: 24, waveHeightM: 0.3 });
    expect(weather.plan.alerts.map((alert) => alert.kind).sort()).toEqual(['heat', 'sea']);
    expect(weather.plan.arrival.time >= '18:00').toBe(true);
    const forecastCall = fetchSpy.mock.calls
      .map(([input]) => new URL(input instanceof Request ? input.url : input.toString()))
      .find((url) => url.hostname === 'api.open-meteo.com');
    expect(forecastCall?.searchParams.get('latitude')).toBe('43.95');
    expect(forecastCall?.searchParams.get('longitude')).toBe('28.633');
    expect(forecastCall?.searchParams.get('timezone')).toBe('Europe/Bucharest');
  });

  it('falls back to typical days when Open-Meteo is unreachable', async () => {
    await insertEventSoon(t.db, 'offline-week', 9, 1);
    stubOpenMeteo(() => Promise.reject(new TypeError('fetch failed')));
    const response = await t.visitor().get('/api/weather?eventId=offline-week').expect(200);
    expect(weatherResponseSchema.parse(response.body).kind).toBe('typical');
  });
});
