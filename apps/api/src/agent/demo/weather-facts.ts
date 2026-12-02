import type { Locale, WeatherResponse } from '@eps/contracts';
import { formatList } from '../../common/display-format.js';
import type { DemoFacts } from './demo-facts.js';
import type { DemoScript } from './demo-script.js';

function lowerFirst(text: string): string {
  return text.charAt(0).toLocaleLowerCase() + text.slice(1);
}

/** Adds the weather's numbers, alerts and packing list to an event's facts. */
export function addWeatherFacts(
  facts: DemoFacts,
  weather: WeatherResponse,
  script: DemoScript,
  locale: Locale,
): DemoFacts {
  const { days, plan, kind } = weather;
  facts.vars.kindLabel = script.fragments[kind]?.[locale] ?? kind;
  facts.vars.kindNote = lowerFirst(facts.vars.kindLabel);
  if (days.length > 0) {
    facts.conditions.add('has_days');
    facts.vars.tempMax = String(Math.round(Math.max(...days.map((day) => day.tempMaxC))));
    facts.vars.tempMin = String(Math.round(Math.min(...days.map((day) => day.tempMinC))));
  } else {
    facts.conditions.add('no_days');
  }
  if (plan.alerts.length > 0) {
    facts.conditions.add('has_alerts');
    facts.vars.alerts = plan.alerts.map((alert) => alert.message).join(' ');
  }
  if (plan.bring.length > 0) {
    facts.conditions.add('has_bring');
    const labels = plan.bring.map((item) => lowerFirst(item.label));
    facts.vars.bring = formatList(labels, locale);
  }
  facts.vars.arrival = plan.arrival.time;
  return facts;
}
