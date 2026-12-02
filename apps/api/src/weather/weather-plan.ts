import type {
  BringItem,
  Locale,
  WeatherAlert,
  WeatherAlertKind,
  WeatherPlan,
} from '@eps/contracts';
import type { MetricDay, WeatherRule } from './weather-data.js';

/** weather_rules.json ids → the contract's alert kinds. */
const ALERT_KINDS: Record<string, WeatherAlertKind> = {
  'uv-high': 'uv',
  heat: 'heat',
  'wind-strong': 'wind',
  'night-cool': 'cold_night',
  'sea-swim': 'sea',
};

/** The arrival note when no rule moves the time: the event's own start. */
const AT_START: Record<Locale, string> = {
  ro: 'La deschiderea porților.',
  en: 'When the gates open.',
};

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

/** The rule's pack labels joined; a rule with nothing to pack shows its message. */
function actionText(rule: WeatherRule, locale: Locale): string {
  const labels = rule.action.pack.map((item) => item.label[locale]);
  return labels.length > 0 ? labels.join(', ') : rule.message[locale];
}

/**
 * The plan from the rules: what to bring, when to arrive (the event's start, or a rule's later
 * `after`), and one alert per rule that fires. An alert's date is null when it fires on every day
 * of the event, else the first day it fires.
 */
export function buildWeatherPlan(
  rules: readonly WeatherRule[],
  days: readonly MetricDay[],
  startTime: string,
  locale: Locale,
): WeatherPlan {
  const alerts: WeatherAlert[] = [];
  const bring = new Map<string, BringItem>();
  let arrival = { time: startTime, note: AT_START[locale] };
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
