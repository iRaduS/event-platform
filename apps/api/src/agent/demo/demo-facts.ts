import type { CatalogEvent, Locale } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { CatalogService } from '../../catalog/catalog.service.js';
import { upcomingRise } from '../../catalog/price-rise.js';
import {
  formatDate,
  formatDateRange,
  formatList,
  formatRon,
  formatRonTimes,
} from '../../common/display-format.js';
import { ProfileService } from '../../profile/profile.service.js';
import { RecoService } from '../../reco/reco.service.js';
import { WeatherService } from '../../weather/weather.service.js';
import type { AgentTurn } from '../agent-turn.js';
import { budgetCentsFrom, groupSizeFrom, namedEvent } from './demo-intent.js';
import type { DemoScript, DemoScriptId } from './demo-script.js';
import { fillTemplate } from './fill-template.js';
import { addWeatherFacts } from './weather-facts.js';

/** Values for a script's placeholders and the conditions its `when` lists test. */
export interface DemoFacts {
  vars: Record<string, string>;
  conditions: Set<string>;
}

const RECOMMENDATIONS = 3;

/** Reads every number a scripted answer says from the catalog, the weather or the ranking. */
@Injectable()
export class DemoFactsBuilder {
  constructor(
    private readonly catalog: CatalogService,
    private readonly reco: RecoService,
    private readonly profiles: ProfileService,
    private readonly weather: WeatherService,
  ) {}

  async build(id: DemoScriptId, script: DemoScript, turn: AgentTurn): Promise<DemoFacts> {
    const { items } = await this.catalog.list();
    const { message, context } = turn.request;
    const pageEvent = items.find((event) => event.id === context.eventId);
    const scriptEvent = items.find((event) => event.id === script.eventId);
    const chosen = namedEvent(message, items) ?? pageEvent ?? scriptEvent;
    if (!chosen || !scriptEvent) throw new Error(`No event for the ${id} script`);
    switch (id) {
      case 'group_budget':
        return this.withPage(this.groupBudget(scriptEvent, script, turn), scriptEvent, turn);
      case 'price_for_four':
        return this.withPage(this.prices(chosen, script, turn), chosen, turn);
      case 'weather': {
        const { locale } = turn.request;
        const weather = await this.weather.forEvent(chosen.id, locale);
        const facts = addWeatherFacts(this.eventFacts(chosen, locale), weather, script, locale);
        return this.withPage(facts, chosen, turn);
      }
      case 'recommend': {
        const facts = await this.recommend(items, script, turn);
        const top = items.find((event) => event.id === facts.vars.eventId);
        return top ? this.withPage(facts, top, turn) : facts;
      }
    }
  }

  private eventFacts(event: CatalogEvent, locale: Locale): DemoFacts {
    const dates = formatDateRange(event.startsAt, event.endsAt, locale);
    return { vars: { eventId: event.id, eventName: event.name, dates }, conditions: new Set() };
  }

  private groupBudget(event: CatalogEvent, script: DemoScript, turn: AgentTurn): DemoFacts {
    const { locale, message } = turn.request;
    const tier = event.tiers.find((candidate) => candidate.id === script.tierId);
    if (!tier) throw new Error(`No tier ${String(script.tierId)}`);
    const size = groupSizeFrom(message);
    const budget = budgetCentsFrom(message);
    const facts = this.eventFacts(event, locale);
    Object.assign(facts.vars, {
      tierId: tier.id,
      tierName: tier.name,
      groupSize: String(size),
      perPerson: formatRon(tier.totalCents, locale),
      groupTotal: formatRonTimes(tier.totalCents, size, locale),
      ...(budget === undefined ? {} : { budgetPerPerson: formatRon(budget, locale) }),
    });
    facts.conditions.add(budget === undefined ? 'no_budget' : 'has_budget');
    const fits = budget === undefined || tier.totalCents <= budget;
    facts.conditions.add(fits ? 'within_budget' : 'over_budget');
    return facts;
  }

  private prices(event: CatalogEvent, script: DemoScript, turn: AgentTurn): DemoFacts {
    const { locale, message } = turn.request;
    const qty = groupSizeFrom(message);
    const facts = this.eventFacts(event, locale);
    const line = (name: string, total: number) =>
      fillTemplate(script.fragments.tierLine?.[locale] ?? '', {
        tierName: name,
        groupTotal: formatRonTimes(total, qty, locale),
        perPerson: formatRon(total, locale),
      });
    facts.vars.qty = String(qty);
    facts.vars.tierLines = event.tiers.map((tier) => line(tier.name, tier.totalCents)).join('; ');
    const onSale = event.tiers.find((tier) => tier.available > 0);
    if (onSale) {
      facts.conditions.add('has_tier_on_sale');
      Object.assign(facts.vars, {
        tierId: onSale.id,
        tierName: onSale.name,
        perPerson: formatRon(onSale.totalCents, locale),
        groupTotal: formatRonTimes(onSale.totalCents, qty, locale),
      });
    }
    const now = Date.now();
    const [rising] = event.tiers
      .flatMap((tier) => {
        const rise = upcomingRise(tier, now);
        return rise ? [{ tier, rise }] : [];
      })
      .sort((a, b) => Date.parse(a.rise.at) - Date.parse(b.rise.at));
    if (rising) {
      const { tier, rise } = rising;
      facts.conditions.add('has_price_rise');
      Object.assign(facts.vars, {
        riseTier: tier.name,
        riseDate: formatDate(rise.at, locale),
        risePerPerson: formatRon(rise.nextPriceCents + tier.feeCents, locale),
      });
    } else {
      facts.conditions.add('no_price_rise');
    }
    return facts;
  }

  private async recommend(
    items: CatalogEvent[],
    script: DemoScript,
    turn: AgentTurn,
  ): Promise<DemoFacts> {
    const { locale } = turn.request;
    const profile = await this.profiles.find(turn.sessionId);
    const ranked = await this.reco.recommend(turn.sessionId, {
      ...profile,
      context: {},
      k: RECOMMENDATIONS,
      locale,
    });
    const events = ranked.items.flatMap((item) => {
      const event = items.find((candidate) => candidate.id === item.eventId);
      return event ? [{ event, reasons: item.reasons }] : [];
    });
    const [top, ...others] = events;
    if (!top) throw new Error('The ranking returned no events');
    const facts = this.eventFacts(top.event, locale);
    const entry = Math.min(...top.event.tiers.map((tier) => tier.totalCents));
    Object.assign(facts.vars, {
      fromPerPerson: formatRon(entry, locale),
      reason: top.reasons[0]?.label ?? script.fragments.noReason?.[locale] ?? '',
      others: formatList(
        others.map(({ event }) => event.name),
        locale,
      ),
    });
    const { energy, group, sound } = profile.answers;
    const answered = energy !== undefined || group !== undefined || sound.length > 0;
    facts.conditions.add(answered ? 'has_profile' : 'no_profile');
    if (others.length > 0) facts.conditions.add('has_others');
    return facts;
  }

  /** Conditions about the page the person is on, relative to the script's event. */
  private withPage(facts: DemoFacts, event: CatalogEvent, turn: AgentTurn): DemoFacts {
    const { route, eventId } = turn.request.context;
    if (eventId !== event.id) facts.conditions.add('not_on_event');
    if (route.startsWith('/universe')) facts.conditions.add('on_universe');
    return facts;
  }
}
