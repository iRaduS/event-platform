import { randomUUID } from 'node:crypto';
import {
  type AgentContext,
  type AgentStreamEvent,
  agentStreamEventSchema,
  type Locale,
  NOVA_DEMO_PROMPT_IDS,
  NOVA_DEMO_PROMPTS,
} from '@eps/contracts';
import { Logger } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AgentDataTools } from '../src/agent/tools/data-tools.js';
import { ticketTiers } from '../src/database/schema/index.js';
import { startTestApp, type TestApp } from './support/test-app.js';

const LOCALES: Locale[] = ['ro', 'en'];
/** Not a chip: answered by the recommendation trace. */
const FREE_QUESTION: Record<Locale, string> = {
  ro: 'Ce îmi recomanzi?',
  en: 'What do you suggest?',
};
const ON_EVENT: AgentContext = { route: '/e/galaxia-2027', eventId: 'galaxia-2027' };
const CONTEXTS: AgentContext[] = [{ route: '/universe' }, ON_EVENT];

const pricesSchema = z.object({
  tiers: z.array(z.object({ priceRisesOn: z.string().nullable() })),
});

/** `event: <type>\ndata: <json>` blocks, each parsed with the contract the web uses. */
function parseStream(body: string): AgentStreamEvent[] {
  return body
    .split('\n\n')
    .filter((block) => block.trim() !== '')
    .map((block) => {
      const type = /^event: (.+)$/m.exec(block)?.[1];
      const data: unknown = JSON.parse(/^data: (.+)$/m.exec(block)?.[1] ?? 'null');
      return agentStreamEventSchema.parse({ type, data });
    });
}

describe('POST /api/agent/stream in demo mode', () => {
  let t: TestApp;
  const ask = async (message: string, locale: Locale, context: AgentContext) => {
    const response = await t
      .visitor()
      .post('/api/agent/stream')
      .send({ message, locale, context })
      .buffer(true)
      .expect(200);
    return parseStream(response.text);
  };

  beforeAll(async () => {
    t = await startTestApp();
  });
  afterAll(async () => {
    await t.close();
  });

  it('streams the three demo prompts and the recommendation trace in both languages, all parsing', async () => {
    // A filled-in UI call that breaks the contract would end the script early, logged as an error.
    const errors = vi.spyOn(Logger.prototype, 'error');
    const questions = LOCALES.flatMap((locale) =>
      [
        ...NOVA_DEMO_PROMPT_IDS.map((id) => NOVA_DEMO_PROMPTS[id][locale]),
        FREE_QUESTION[locale],
      ].map((message) => ({ message, locale })),
    );
    const runs = questions.flatMap(({ message, locale }) =>
      CONTEXTS.map((context) => ask(message, locale, context)),
    );
    const streams = await Promise.all(runs);
    for (const events of streams) {
      expect(events.at(-1)).toEqual({ type: 'done', data: { mode: 'demo' } });
      expect(events.some((event) => event.type === 'text')).toBe(true);
    }
    const tools = new Set(streams.flat().flatMap((e) => (e.type === 'ui' ? [e.data.tool] : [])));
    expect([...tools].sort()).toEqual(
      ['add_to_cart', 'open_event', 'scroll_to', 'show_weather_plan', 'spotlight'].sort(),
    );
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it('quotes no price rise whose date has passed, live (get_prices) or scripted', async () => {
    const turn = {
      sessionId: randomUUID(),
      clientIp: undefined,
      request: { message: 'prices', locale: 'en' as const, context: ON_EVENT },
      signal: AbortSignal.timeout(5_000),
      emit: () => undefined,
    };
    const risesOn = async () => {
      const result = await t.app
        .get(AgentDataTools)
        .run('get_prices', { eventId: 'galaxia-2027' }, turn);
      return pricesSchema.parse(result).tiers.map((tier) => tier.priceRisesOn);
    };
    expect((await risesOn()).some((date) => date !== null)).toBe(true);

    await t.db
      .update(ticketTiers)
      .set({ priceRisesAt: sql`now() - interval '1 day'` })
      .where(eq(ticketTiers.eventId, 'galaxia-2027'));
    expect((await risesOn()).every((date) => date === null)).toBe(true);
    const events = await ask(NOVA_DEMO_PROMPTS.price_for_four.en, 'en', ON_EVENT);
    expect(events).toContainEqual({
      type: 'ui',
      data: {
        tool: 'spotlight',
        args: { targetId: 'price-ladder', text: 'Every price includes the fees' },
      },
    });
  });
});
