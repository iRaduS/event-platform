import type { Locale } from '@eps/contracts';
import { Injectable, Logger } from '@nestjs/common';
import { NovaBudget } from '../budget/nova-budget.js';
import { type AgentTurn, uiCallKey } from './agent-turn.js';
import { DemoAgent } from './demo/demo-agent.js';
import { LiveAgent } from './live/live-agent.js';

const OFFLINE: Record<Locale, string> = {
  ro: 'Nova e offline acum. Continuă manual: catalogul și coșul merg în continuare.',
  en: 'Nova is offline right now. Carry on by hand: the catalog and the cart still work.',
};

function describe(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

/**
 * Answers one turn: live through the provider when one is configured and the budget allows it;
 * otherwise, or when the live turn times out or fails, the scripted route finishes on the same
 * stream with `done {mode:'demo'}`.
 */
@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(
    private readonly live: LiveAgent,
    private readonly demo: DemoAgent,
    private readonly budget: NovaBudget,
  ) {}

  async answer(turn: AgentTurn): Promise<void> {
    if (!this.live.enabled || !(await this.budget.allowNovaTurn(turn.clientIp))) {
      return this.scripted(turn);
    }
    const outcome = await this.live.run(turn);
    if (outcome.ok) {
      turn.emit({ type: 'done', data: { mode: 'live' } });
      return;
    }
    if (turn.signal.aborted) return;
    this.logger.warn(`Live turn failed, finishing on the script: ${describe(outcome.error)}`);
    if (outcome.wroteText) turn.emit({ type: 'text', data: { delta: '\n\n' } });
    await this.scripted(turn, new Set(outcome.shown.map(uiCallKey)));
  }

  private async scripted(turn: AgentTurn, skip?: ReadonlySet<string>): Promise<void> {
    try {
      await this.demo.run(turn, skip);
    } catch (error) {
      if (turn.signal.aborted) return;
      this.logger.error(`Scripted turn failed: ${describe(error)}`);
      turn.emit({ type: 'text', data: { delta: OFFLINE[turn.request.locale] } });
    }
    turn.emit({ type: 'done', data: { mode: 'demo' } });
  }
}
