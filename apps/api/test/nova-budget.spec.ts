import { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AgentService } from '../src/agent/agent.service.js';
import type { AgentTurn } from '../src/agent/agent-turn.js';
import type { DemoAgent } from '../src/agent/demo/demo-agent.js';
import type { LiveAgent } from '../src/agent/live/live-agent.js';
import { NovaBudget } from '../src/budget/nova-budget.js';
import type { Env } from '../src/config/env.schema.js';
import { MemoryStore } from '../src/shared-state/memory-store.js';
import type { SharedStore } from '../src/shared-state/shared-store.js';

type Limits = Pick<Env, 'NOVA_IP_TURNS_PER_MINUTE' | 'NOVA_DAILY_TURNS' | 'NOVA_DAILY_VOICE_CLIPS'>;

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
    expect(await times(3, () => budget.allowNovaTurn('203.0.113.7'))).toEqual([true, true, false]);
    expect(await budget.allowNovaTurn('198.51.100.4')).toBe(true);
    vi.setSystemTime(Date.now() + 61_000);
    expect(await budget.allowNovaTurn('203.0.113.7')).toBe(true);
  });

  it('caps live turns and voice clips per UTC day for every IP and Studio together', async () => {
    const budget = budgetOf(store, { NOVA_DAILY_TURNS: 3, NOVA_DAILY_VOICE_CLIPS: 1 });
    expect(await budget.allowNovaTurn('203.0.113.7')).toBe(true);
    expect(await budget.allowStudioDraft()).toBe(true);
    expect(await budget.allowNovaTurn('198.51.100.4')).toBe(true);
    expect(await budget.allowNovaTurn('192.0.2.1')).toBe(false);
    expect(await budget.allowStudioDraft()).toBe(false);
    expect(await times(2, () => budget.allowVoiceClip())).toEqual([true, false]);
    vi.setSystemTime(new Date('2026-12-03T00:00:30Z'));
    expect(await budget.allowNovaTurn('192.0.2.1')).toBe(true);
    expect(await budget.allowVoiceClip()).toBe(true);
  });

  it('fails closed when the store is unreachable', async () => {
    const unreachable = new UnreachableStore();
    const budget = budgetOf(unreachable);
    expect(await budget.allowNovaTurn('203.0.113.7')).toBe(false);
    expect(await budget.allowStudioDraft()).toBe(false);
    expect(await budget.allowVoiceClip()).toBe(false);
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
      clientIp: '203.0.113.7',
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
