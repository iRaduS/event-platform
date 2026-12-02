import type { UiToolCall } from '@eps/contracts';
import { Inject, Injectable } from '@nestjs/common';
import { CatalogService } from '../../catalog/catalog.service.js';
import { LLM_PROVIDER, type LlmProvider } from '../../llm/llm-provider.js';
import type { AgentTurn } from '../agent-turn.js';
import { NovaThemes } from '../nova-themes.js';
import { AgentToolExecutor } from '../tools/tool-executor.js';
import { novaContext, novaInstructions } from './system-prompt.js';
import { runToolLoop } from './tool-loop.js';

/** CLAUDE.md: a live turn gets 8 seconds, then the scripted route takes over. */
export const LIVE_TURN_TIMEOUT_MS = 8_000;

export type LiveOutcome =
  { ok: true } | { ok: false; error: unknown; shown: UiToolCall[]; wroteText: boolean };

/** One live turn through the configured provider, on the shared tool loop. */
@Injectable()
export class LiveAgent {
  constructor(
    @Inject(LLM_PROVIDER) private readonly provider: LlmProvider | null,
    private readonly catalog: CatalogService,
    private readonly themes: NovaThemes,
    private readonly tools: AgentToolExecutor,
  ) {}

  get enabled(): boolean {
    return this.provider !== null;
  }

  async run(turn: AgentTurn): Promise<LiveOutcome> {
    const shown: UiToolCall[] = [];
    let written = '';
    const failed = (error: unknown): LiveOutcome => ({
      ok: false,
      error,
      shown,
      wroteText: written !== '',
    });
    if (!this.provider) return failed(new Error('No provider'));
    const signal = AbortSignal.any([turn.signal, AbortSignal.timeout(LIVE_TURN_TIMEOUT_MS)]);
    const { request } = turn;
    try {
      const { items } = await this.catalog.list();
      const theme = await this.themes.forContext(request.context.eventId);
      const chat = this.provider.startChat({
        instructions: novaInstructions(theme, request.locale, items),
        context: novaContext(request.context),
        history: request.history ?? [],
        message: request.message,
        tools: this.tools.specs,
      });
      let roundStart = true;
      const onText = (delta: string) => {
        // Text from a later round starts a new paragraph rather than running on.
        const separator = roundStart && written !== '' && !/\s$/.test(written) ? '\n\n' : '';
        roundStart = false;
        written += separator + delta;
        turn.emit({ type: 'text', data: { delta: separator + delta } });
      };
      await runToolLoop(
        chat,
        (call) => {
          roundStart = true;
          return this.tools.execute(call, turn, shown);
        },
        onText,
        signal,
      );
      return { ok: true };
    } catch (error) {
      return failed(error);
    }
  }
}
