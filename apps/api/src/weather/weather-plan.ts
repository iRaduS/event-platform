import type {
  BringItem,
  Locale,
  WeatherAlert,
  WeatherAlertKind,
  WeatherPlan,
} from '@eps/contracts';
import { formatList } from '../common/display-format.js';
import type { MetricDay, WeatherRule } from './weather-data.js';

/** weather_rules.json ids → the contract's alert kinds. */
const ALERT_KINDS: Record<string, WeatherAlertKind> = {
  'uv-high': 'uv',
  heat: 'heat',
  'wind-strong': 'wind',
  'night-cool': 'cold_night',
  'sea-swim': 'sea',
};

const COPY: Record<Locale, { bring: string; arriveAfter: string; arrival: string }> = {
  ro: {
    bring: 'Ia cu tine:',
    arriveAfter: 'Vino după',
    arrival: 'Cu o jumătate de oră înainte de start, ca să intri fără grabă.',
  },
  en: {
    bring: 'Bring:',
    arriveAfter: 'Arrive after',
    arrival: 'Half an hour before the start, so you get in without a rush.',
  },
};

const EARLY_ARRIVAL_MINUTES = 30;

const COMPARE = {
  '>=': (a: number, b: number) => a >= b,
  '>': (a: number, b: number) => a > b,
  '<=': (a: number, b: number) => a <= b,
  '<': (a: number, b: number) => a < b,
} as const;

/** A missing value never fires a rule. */
function fires(rule: WeatherRule, day: MetricDay): boolean {
  return rule.condition.all.every(({ metric, op, value }) => {
    const measured = day[metric];
    return measured !== null && COMPARE[op](measured, value);
  });
}

function minutesBefore(time: string, minutes: number): string {
  const [hours = 0, mins = 0] = time.split(':').map(Number);
  const total = (hours * 60 + mins - minutes + 24 * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function actionText(rule: WeatherRule, locale: Locale): string {
  const copy = COPY[locale];
  const parts = [];
  if (rule.action.arrival) parts.push(`${copy.arriveAfter} ${rule.action.arrival.after}.`);
  const labels = rule.action.pack.map((item) => item.label[locale]);
  if (labels.length > 0) parts.push(`${copy.bring} ${formatList(labels, locale)}.`);
  return parts.join(' ');
}

/**
 * The plan from the rules: what to bring, when to arrive, and one alert per rule that fires. An
 * alert's date is null when it fires on every day of the event, else the first day it fires.
 */
export function buildWeatherPlan(
  rules: readonly WeatherRule[],
  days: readonly MetricDay[],
  startTime: string,
  locale: Locale,
): WeatherPlan {
  const alerts: WeatherAlert[] = [];
  const bring = new Map<string, BringItem>();
  let arrival = {
    time: minutesBefore(startTime, EARLY_ARRIVAL_MINUTES),
    note: COPY[locale].arrival,
  };
  for (const rule of rules) {
    const kind = ALERT_KINDS[rule.id];
    const firing = days.filter((day) => fires(rule, day));
    const [first] = firing;
    if (kind === undefined || !first) continue;
    alerts.push({
      kind,
      severity: rule.severity,
      message: rule.message[locale],
      action: actionText(rule, locale),
      date: firing.length === days.length ? null : first.date,
    });
    for (const item of rule.action.pack) {
      bring.set(item.id, { id: item.id, label: item.label[locale] });
    }
    const after = rule.action.arrival?.after;
    if (after !== undefined && after > arrival.time) {
      arrival = { time: after, note: rule.message[locale] };
    }
  }
  return { bring: [...bring.values()], arrival, alerts };
}
