import {
  AGENT_STATIC_TARGETS,
  type AgentStreamRequest,
  centsToRon,
  eventCardTarget,
  type Locale,
  NOVA_DEMO_PROMPT_IDS,
  NOVA_DEMO_PROMPTS,
  type NovaDemoPromptId,
  tierTarget,
} from '@eps/contracts';
import { eventsWithStock } from '../commerce/inventory';
import { typicalWeather } from '../weather/plan';
import { COPY } from './copy';
import { Script, type Timed } from './script';

const GALAXIA = 'galaxia-2027';
const GROUP = 4;
const BUDGET_EUR = 150;

function ron(cents: number, locale: Locale): string {
  return `${new Intl.NumberFormat(locale === 'ro' ? 'ro-RO' : 'en-GB').format(centsToRon(cents))} RON`;
}

const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');

export function demoPromptOf(message: string): NovaDemoPromptId | undefined {
  const asked = normalize(message);
  return NOVA_DEMO_PROMPT_IDS.find((id) =>
    Object.values(NOVA_DEMO_PROMPTS[id]).some((prompt) => normalize(prompt) === asked),
  );
}

function eventOrGalaxia(eventId: string | undefined) {
  const events = eventsWithStock();
  return events.find((e) => e.id === eventId) ?? events.find((e) => e.id === GALAXIA);
}

/** The scripted answer to one question, or the generic fallback; always ends with done(demo). */
export function traceFor({ message, locale, context }: AgentStreamRequest): Timed[] {
  const copy = COPY[locale];
  const prompt = demoPromptOf(message);
  const event = eventOrGalaxia(prompt === 'price_for_four' ? context.eventId : GALAXIA);
  const tier = event?.tiers.find((t) => t.available > 0);
  if (!prompt || !event || !tier)
    return new Script().step(copy.fallback.step).say(copy.fallback.text).done();

  const each = ron(tier.totalCents, locale);
  const four = `${new Intl.NumberFormat(locale).format(centsToRon(tier.totalCents) * GROUP)} RON`;

  if (prompt === 'group_budget') {
    const fits = tier.totalCents <= BUDGET_EUR * 100;
    return new Script()
      .steps(copy.group.steps)
      .ui({
        tool: 'spotlight',
        args: { targetId: eventCardTarget(event.id), text: copy.group.card(event.name, fits) },
      })
      .ui({ tool: 'open_event', args: { eventId: event.id } }, 2400)
      .ui({
        tool: 'spotlight',
        args: { targetId: AGENT_STATIC_TARGETS.tiers, text: copy.group.tiers(tier.name, each) },
      })
      .ui({ tool: 'add_to_cart', args: { tierId: tier.id, qty: GROUP } }, 2400)
      .say(copy.group.answer(event.name, tier.name, each, four))
      .done();
  }
  if (prompt === 'price_for_four') {
    const script = new Script().steps(copy.price.steps(event.name));
    if (context.eventId !== event.id)
      script.ui({ tool: 'open_event', args: { eventId: event.id } });
    return script
      .ui({ tool: 'scroll_to', args: { sectionId: AGENT_STATIC_TARGETS.tiers } })
      .ui({
        tool: 'spotlight',
        args: { targetId: tierTarget(tier.id), text: copy.price.tier(tier.name, each, four) },
      })
      .ui(
        {
          tool: 'spotlight',
          args: { targetId: AGENT_STATIC_TARGETS.priceLadder, text: copy.price.ladder },
        },
        2400,
      )
      .say(copy.price.answer(tier.name, each, four))
      .done();
  }
  const weather = typicalWeather(event, locale);
  const [day] = weather.days;
  const advice = weather.plan.alerts.map((a) => a.message).join(' ');
  return new Script()
    .steps(copy.weather.steps)
    .ui({ tool: 'show_weather_plan', args: { eventId: event.id } })
    .ui(
      {
        tool: 'spotlight',
        args: { targetId: AGENT_STATIC_TARGETS.weatherPlan, text: copy.weather.spot },
      },
      1800,
    )
    .say(
      copy.weather.answer(
        event.name,
        Math.round(day?.tempMaxC ?? 0),
        Math.round(day?.tempMinC ?? 0),
        advice,
      ),
    )
    .done();
}
