import type {
  BringItem,
  CatalogEvent,
  Locale,
  WeatherAlert,
  WeatherAlertKind,
  WeatherDay,
  WeatherResponse,
} from '@eps/contracts';
import rules from '@data/generated/weather_rules.json';
import typical from '@data/generated/weather_typical.json';
import { venue } from '@data/seed_facts.json';

type TypicalDay = (typeof typical.days)[number];
type Rule = (typeof rules)[number];
type Metric = keyof Omit<TypicalDay, 'month_day'>;

const KIND: Record<string, WeatherAlertKind> = {
  'uv-high': 'uv',
  heat: 'heat',
  'wind-strong': 'wind',
  'night-cool': 'cold_night',
  'sea-swim': 'sea',
};

const ARRIVAL_NOTE = {
  ro: { gates: 'La deschiderea porților.', heat: 'Vino după 18:00, când se răcorește.' },
  en: { gates: 'When the gates open.', heat: 'Come after 18:00, when it cools down.' },
};

const byMonthDay = new Map(typical.days.map((d) => [d.month_day, d]));
const isoDate = new Intl.DateTimeFormat('en-CA', { timeZone: venue.timezone });
const clock = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: venue.timezone,
});

function eventDates(event: CatalogEvent): string[] {
  const first = isoDate.format(new Date(event.startsAt));
  const last = isoDate.format(new Date(event.endsAt));
  const dates: string[] = [];
  for (let day = Date.parse(first); day <= Date.parse(last); day += 86_400_000) {
    dates.push(new Date(day).toISOString().slice(0, 10));
  }
  return dates;
}

function holds(rule: Rule, day: TypicalDay): boolean {
  return rule.condition.all.every(({ metric, op, value }) => {
    const actual = day[metric as Metric];
    return op === '>=' ? actual >= value : op === '<=' ? actual <= value : actual < value;
  });
}

/** The API's typical-weather branch: climatology for the event's days, rules into a plan. */
export function typicalWeather(event: CatalogEvent, locale: Locale): WeatherResponse {
  const days = eventDates(event).flatMap((date) => {
    const t = byMonthDay.get(date.slice(5));
    return t ? [{ date, t }] : [];
  });
  const alerts: WeatherAlert[] = [];
  const bring = new Map<string, BringItem>();
  let arrival = clock.format(new Date(event.startsAt));
  let heat = false;

  for (const rule of rules) {
    const hits = days.filter(({ t }) => holds(rule, t));
    const kind = KIND[rule.id];
    const [firstHit] = hits;
    if (!firstHit || !kind) continue;
    const pack = rule.action.pack.map((p) => ({ id: p.id, label: p.label[locale] }));
    for (const item of pack) bring.set(item.id, item);
    if (rule.action.arrival && rule.action.arrival.after > arrival) {
      arrival = rule.action.arrival.after;
      heat = true;
    }
    alerts.push({
      kind,
      severity: rule.severity as WeatherAlert['severity'],
      message: rule.message[locale],
      action: pack.map((p) => p.label).join(', ') || ARRIVAL_NOTE[locale].heat,
      date: hits.length === days.length ? null : firstHit.date,
    });
  }

  return {
    eventId: event.id,
    kind: 'typical',
    days: days.map(({ date, t }): WeatherDay => ({
      date,
      tempMaxC: t.temperature_2m_max,
      tempMinC: t.temperature_2m_min,
      apparentTempMaxC: t.apparent_temperature_max,
      uvIndexMax: t.uv_index_max,
      windSpeedMaxKmh: t.wind_speed_10m_max,
      precipitationProbability: t.precipitation_probability_max,
      seaTempC: t.sea_surface_temperature,
      waveHeightM: t.wave_height_max,
    })),
    plan: {
      bring: [...bring.values()],
      arrival: { time: arrival, note: ARRIVAL_NOTE[locale][heat ? 'heat' : 'gates'] },
      alerts,
    },
  };
}
