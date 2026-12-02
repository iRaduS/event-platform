import { type CatalogEvent, centsToRon, type Locale } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import type { z } from 'zod';
import { CatalogService } from '../../catalog/catalog.service.js';
import { upcomingRise } from '../../catalog/price-rise.js';
import {
  formatDate,
  formatDateRange,
  formatRon,
  formatRonTimes,
} from '../../common/display-format.js';
import { normalizeText } from '../../common/normalize-text.js';
import { ProfileService } from '../../profile/profile.service.js';
import { RecoService } from '../../reco/reco.service.js';
import { WeatherService } from '../../weather/weather.service.js';
import type { AgentTurn } from '../agent-turn.js';
import { type DataToolName, dataToolSchemas } from './tool-schemas.js';

type Input<T extends DataToolName> = z.infer<(typeof dataToolSchemas)[T]>;

const SEARCH_LIMIT = 8;
const DEFAULT_RECOMMENDATIONS = 3;

function entryCents(event: CatalogEvent): number | null {
  const totals = event.tiers.map((tier) => tier.totalCents);
  return totals.length > 0 ? Math.min(...totals) : null;
}

function matches(event: CatalogEvent, query: string | undefined): boolean {
  if (query === undefined) return true;
  const haystack = normalizeText([event.name, event.description, ...event.tags].join(' '));
  const words = normalizeText(query)
    .split(' ')
    .filter((word) => word.length >= 3);
  return words.length === 0 || words.some((word) => haystack.includes(word));
}

/** Server-side tools: catalog facts only, every price a total with fees in RON. */
@Injectable()
export class AgentDataTools {
  constructor(
    private readonly catalog: CatalogService,
    private readonly reco: RecoService,
    private readonly profiles: ProfileService,
    private readonly weather: WeatherService,
  ) {}

  /** The JSON the model reads back. Rejects on unknown ids, which the loop reports as an error. */
  async run(name: DataToolName, input: unknown, turn: AgentTurn): Promise<unknown> {
    const { locale } = turn.request;
    switch (name) {
      case 'search_events':
        return this.search(dataToolSchemas.search_events.parse(input), locale);
      case 'get_prices':
        return this.prices(dataToolSchemas.get_prices.parse(input), locale);
      case 'get_weather':
        return this.weatherFor(dataToolSchemas.get_weather.parse(input), locale);
      case 'recommend':
        return this.recommend(dataToolSchemas.recommend.parse(input), turn);
    }
  }

  summarize(event: CatalogEvent, locale: Locale) {
    const entry = entryCents(event);
    return {
      id: event.id,
      name: event.name,
      kind: event.kind,
      dates: formatDateRange(event.startsAt, event.endsAt, locale),
      tags: event.tags,
      artists: event.artists,
      fromPerPerson: entry === null ? null : formatRon(entry, locale),
      demo: event.demo,
    };
  }

  private async search(input: Input<'search_events'>, locale: Locale) {
    const { items } = await this.catalog.list();
    const budgetRon = input.maxTotalRonPerPerson;
    return items
      .filter((event) => input.kind === undefined || event.kind === input.kind)
      .filter((event) => matches(event, input.query))
      .filter((event) => {
        const entry = entryCents(event);
        return budgetRon === undefined || (entry !== null && centsToRon(entry) <= budgetRon);
      })
      .slice(0, SEARCH_LIMIT)
      .map((event) => this.summarize(event, locale));
  }

  private async prices({ eventId, qty }: Input<'get_prices'>, locale: Locale) {
    const event = await this.catalog.get(eventId);
    const now = Date.now();
    return {
      event: event.name,
      dates: formatDateRange(event.startsAt, event.endsAt, locale),
      tiers: event.tiers.map((tier) => {
        const rise = upcomingRise(tier, now);
        return {
          tierId: tier.id,
          name: tier.name,
          perPerson: formatRon(tier.totalCents, locale),
          ...(qty === undefined
            ? {}
            : { qty, groupTotal: formatRonTimes(tier.totalCents, qty, locale) }),
          available: tier.available,
          priceRisesOn: rise ? formatDate(rise.at, locale) : null,
          perPersonAfterRise: rise ? formatRon(rise.nextPriceCents + tier.feeCents, locale) : null,
          demo: tier.demo,
        };
      }),
    };
  }

  private async weatherFor({ eventId }: Input<'get_weather'>, locale: Locale) {
    const { kind, days, plan } = await this.weather.forEvent(eventId, locale);
    const temps = (pick: (day: (typeof days)[number]) => number) => days.map(pick);
    return {
      kind: kind === 'typical' ? 'typical for the period, not a forecast' : 'forecast',
      days: days.length,
      highestC: days.length > 0 ? Math.max(...temps((day) => day.tempMaxC)) : null,
      lowestC: days.length > 0 ? Math.min(...temps((day) => day.tempMinC)) : null,
      alerts: plan.alerts.map(({ kind: alert, severity, message, date }) => ({
        alert,
        severity,
        message,
        date,
      })),
      bring: plan.bring.map((item) => item.label),
      arrival: plan.arrival,
    };
  }

  private async recommend({ k }: Input<'recommend'>, turn: AgentTurn) {
    const { locale } = turn.request;
    const profile = await this.profiles.find(turn.sessionId);
    const [{ items }, ranked] = await Promise.all([
      this.catalog.list(),
      this.reco.recommend(turn.sessionId, {
        ...profile,
        context: {},
        k: k ?? DEFAULT_RECOMMENDATIONS,
        locale,
      }),
    ]);
    const byId = new Map(items.map((event) => [event.id, event]));
    return ranked.items.flatMap((item) => {
      const event = byId.get(item.eventId);
      if (!event) return [];
      const reasons = item.reasons.map((reason) => reason.label);
      return [{ ...this.summarize(event, locale), reasons }];
    });
  }
}
