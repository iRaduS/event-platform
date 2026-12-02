import { resolve } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AgentService } from '../src/agent/agent.service.js';
import type { AgentTurn } from '../src/agent/agent-turn.js';
import type { DemoAgent } from '../src/agent/demo/demo-agent.js';
import type { LiveAgent } from '../src/agent/live/live-agent.js';
import { SpeechService } from '../src/agent/speech/speech.service.js';
import { NovaBudget } from '../src/budget/nova-budget.js';
import type { CatalogService } from '../src/catalog/catalog.service.js';
import type { Env } from '../src/config/env.schema.js';
import type { LlmProvider } from '../src/llm/llm-provider.js';
import type { MlItemsSync } from '../src/ml/ml-items.sync.js';
import type { OrganizerRepository } from '../src/organizer/organizer.repository.js';
import { OrganizerService } from '../src/organizer/organizer.service.js';
import { MemoryStore } from '../src/shared-state/memory-store.js';
import type { SharedStore } from '../src/shared-state/shared-store.js';

type Limits = Pick<Env, 'NOVA_IP_TURNS_PER_MINUTE' | 'NOVA_DAILY_TURNS' | 'NOVA_DAILY_VOICE_CLIPS'>;

const A = '203.0.113.7';
const B = '198.51.100.4';

const budgetOf = (store: SharedStore, limits: Partial<Limits> = {}) =>
  new NovaBudget(
    store,
    new ConfigService<Env, true>({
      NOVA_IP_TURNS_PER_MINUTE: 100,
      NOVA_DAILY_TURNS: 100,
      NOVA_DAILY_VOICE_CLIPS: 100,
      ...limits,
    }),
  );

async function times(n: number, check: () => Promise<boolean>): Promise<boolean[]> {
  const answers: boolean[] = [];
  for (let i = 0; i < n; i += 1) answers.push(await check());
  return answers;
}

/** A Studio that is full: `create` stops right after the draft, so no database is needed. */
async function fullStudio(budget: NovaBudget, llm: LlmProvider) {
  const organizer = new OrganizerService(
    llm,
    new ConfigService<Env, true>({ DATA_DIR: resolve(import.meta.dirname, '../../../data') }),
    { list: () => Promise.resolve({ items: [] }) } as unknown as CatalogService,
    {
      countStudioEvents: () => Promise.resolve(0),
      insertWithinCap: () => Promise.resolve(false),
    } as unknown as OrganizerRepository,
    {} as unknown as MlItemsSync,
    budget,
  );
  await organizer.onModuleInit();
  return organizer;
}

const BRIEF = {
  brief: 'Două nopți de rock pe plajă: chitări, mosh pit și bere rece lângă mare.',
  accent: '#ff5500',
  name: 'Rock pe Plajă',
};

class UnreachableStore extends MemoryStore {
  override increment(): never {
    throw new Error('Redis is unreachable');
  }
}

describe('NovaBudget', () => {
  let store: MemoryStore;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-02T23:59:00Z') });
    store = new MemoryStore();
  });
  afterEach(() => {
    store.onModuleDestroy();
    vi.useRealTimers();
  });

  it('allows each IP its live turns a minute, then again in the next minute', async () => {
    const budget = budgetOf(store, { NOVA_IP_TURNS_PER_MINUTE: 2 });
    expect(await times(3, () => budget.allowNovaTurn(A))).toEqual([true, true, false]);
    expect(await budget.allowNovaTurn(B)).toBe(true);
    vi.setSystemTime(Date.now() + 61_000);
    expect(await budget.allowNovaTurn(A)).toBe(true);
  });

  it('caps live turns and voice clips per UTC day for every IP and Studio together', async () => {
    const budget = budgetOf(store, { NOVA_DAILY_TURNS: 3, NOVA_DAILY_VOICE_CLIPS: 1 });
    expect(await budget.allowNovaTurn(A)).toBe(true);
    expect(await budget.allowStudioDraft(B)).toBe(true);
    expect(await budget.allowNovaTurn('192.0.2.1')).toBe(true);
    expect(await budget.allowNovaTurn('192.0.2.2')).toBe(false);
    expect(await budget.allowStudioDraft('192.0.2.3')).toBe(false);
    expect(await budget.allowVoiceClip(A)).toBe(true);
    expect(await budget.allowVoiceClip(B)).toBe(false);
    vi.setSystemTime(new Date('2026-12-03T00:00:30Z'));
    expect(await budget.allowNovaTurn('192.0.2.2')).toBe(true);
    expect(await budget.allowVoiceClip(B)).toBe(true);
  });

  it('stops one address at a third of each daily budget while other addresses get through', async () => {
    const budget = budgetOf(store, { NOVA_DAILY_TURNS: 6, NOVA_DAILY_VOICE_CLIPS: 3 });
    expect(await budget.allowNovaTurn(A)).toBe(true);
    expect(await budget.allowStudioDraft(A)).toBe(true);
    expect(await budget.allowNovaTurn(A)).toBe(false);
    expect(await budget.allowStudioDraft(A)).toBe(false);
    expect(await budget.allowNovaTurn(B)).toBe(true);
    expect(await times(2, () => budget.allowVoiceClip(A))).toEqual([true, false]);
    expect(await budget.allowVoiceClip(B)).toBe(true);
  });

  it('spends nothing from the daily budget for an address over its share', async () => {
    const budget = budgetOf(store, { NOVA_DAILY_TURNS: 3 });
    expect(await times(10, () => budget.allowNovaTurn(A))).toEqual([
      true,
      ...Array<boolean>(9).fill(false),
    ]);
    expect(await budget.allowStudioDraft(B)).toBe(true);
    expect(await budget.allowNovaTurn('192.0.2.1')).toBe(true);
    expect(await budget.allowNovaTurn('192.0.2.2')).toBe(false);
  });

  it('counts voice clips and Studio drafts against the address that asks', async () => {
    const budget = budgetOf(store, { NOVA_DAILY_TURNS: 3, NOVA_DAILY_VOICE_CLIPS: 3 });
    const askVoice = vi.spyOn(budget, 'allowVoiceClip');
    const voice = new ConfigService<Env, true>({
      ELEVENLABS_API_KEY: 'test-key',
      ELEVENLABS_VOICE_ID: 'test-voice',
    });
    const speech = new SpeechService(voice, budget);
    // A's one clip (a third of three) is spent: its speech never reaches ElevenLabs.
    expect(await budget.allowVoiceClip(A)).toBe(true);
    const signal = new AbortController().signal;
    expect(await speech.speak('Bună seara!', A, signal)).toBeNull();
    expect(askVoice).toHaveBeenLastCalledWith(A);

    const llm = { generateObject: vi.fn(() => Promise.reject(new Error('offline'))) };
    const studio = await fullStudio(budget, llm as unknown as LlmProvider);
    // A Nova turn spends A's one turn, which its Studio drafts share.
    expect(await budget.allowNovaTurn(A)).toBe(true);
    await expect(studio.create(BRIEF, A)).rejects.toThrow(/at most/);
    expect(llm.generateObject).not.toHaveBeenCalled();
    await expect(studio.create(BRIEF, B)).rejects.toThrow(/at most/);
    expect(llm.generateObject).toHaveBeenCalledOnce();
  });

  it('fails closed when the store is unreachable', async () => {
    const unreachable = new UnreachableStore();
    const budget = budgetOf(unreachable);
    expect(await budget.allowNovaTurn(A)).toBe(false);
    expect(await budget.allowStudioDraft(A)).toBe(false);
    expect(await budget.allowVoiceClip(A)).toBe(false);
    unreachable.onModuleDestroy();
  });

  it('answers from the script, without the provider, once the budget says no', async () => {
    const live = { enabled: true, run: vi.fn() };
    const demo = { run: vi.fn(() => Promise.resolve()) };
    const budget = budgetOf(store, { NOVA_DAILY_TURNS: 0 });
    const agent = new AgentService(
      live as unknown as LiveAgent,
      demo as unknown as DemoAgent,
      budget,
    );
    const emit = vi.fn();
    const turn = {
      sessionId: 'session',
      clientIp: A,
      request: { message: 'Ce e diseară?', locale: 'ro' },
      signal: new AbortController().signal,
      emit,
    } as unknown as AgentTurn;
    await agent.answer(turn);
    expect(live.run).not.toHaveBeenCalled();
    expect(demo.run).toHaveBeenCalledOnce();
    expect(emit).toHaveBeenLastCalledWith({ type: 'done', data: { mode: 'demo' } });
  });
});
