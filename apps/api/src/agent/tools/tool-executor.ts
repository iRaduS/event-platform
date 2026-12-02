import type { Locale, UiToolCall, UiToolName } from '@eps/contracts';
import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { ApiException } from '../../errors/api.exception.js';
import type { LlmToolCall, LlmToolResult, LlmToolSpec } from '../../llm/llm-provider.js';
import type { AgentTurn } from '../agent-turn.js';
import { AgentDataTools } from './data-tools.js';
import {
  type DataToolName,
  dataToolSchemas,
  TOOL_DESCRIPTIONS,
  uiToolSchemas,
} from './tool-schemas.js';
import { AgentUiTools } from './ui-tools.js';

const STEP_LABELS: Record<Locale, Record<DataToolName, string>> = {
  ro: {
    search_events: 'Caut în catalog',
    get_prices: 'Verific prețurile cu taxe',
    get_weather: 'Citesc vremea',
    recommend: 'Caut ce ți se potrivește',
  },
  en: {
    search_events: 'Searching the catalog',
    get_prices: 'Checking prices with fees',
    get_weather: 'Reading the weather',
    recommend: 'Finding what fits you',
  },
};

function isDataTool(name: string): name is DataToolName {
  return Object.hasOwn(dataToolSchemas, name);
}

function isUiTool(name: string): name is UiToolName {
  return Object.hasOwn(uiToolSchemas, name);
}

function toSpec(name: DataToolName | UiToolName, schema: z.ZodType): LlmToolSpec {
  const inputSchema = Object.fromEntries(
    Object.entries(z.toJSONSchema(schema)).filter(([key]) => key !== '$schema'),
  );
  return { name, description: TOOL_DESCRIPTIONS[name], inputSchema };
}

/** Runs one tool call for the loop: data tools on the server, UI tools streamed to the client. */
@Injectable()
export class AgentToolExecutor {
  private readonly logger = new Logger(AgentToolExecutor.name);
  readonly specs: readonly LlmToolSpec[] = [
    ...Object.entries(dataToolSchemas).map(([name, schema]) =>
      toSpec(name as DataToolName, schema),
    ),
    ...Object.entries(uiToolSchemas).map(([name, schema]) => toSpec(name as UiToolName, schema)),
  ];

  constructor(
    private readonly data: AgentDataTools,
    private readonly ui: AgentUiTools,
  ) {}

  /** `shown` collects the UI actions sent, so a scripted fallback does not repeat them. */
  async execute(call: LlmToolCall, turn: AgentTurn, shown: UiToolCall[]): Promise<LlmToolResult> {
    const fail = (content: string): LlmToolResult => ({ callId: call.id, content, isError: true });
    if (isUiTool(call.name)) {
      const checked = await this.ui.check(call.name, call.input);
      if ('error' in checked) return fail(checked.error);
      turn.emit({ type: 'ui', data: checked.call });
      shown.push(checked.call);
      return { callId: call.id, content: this.ui.resultFor(checked.call), isError: false };
    }
    if (!isDataTool(call.name)) return fail(`Unknown tool ${call.name}`);

    const step = { id: call.id, label: STEP_LABELS[turn.request.locale][call.name] };
    turn.emit({ type: 'step', data: { ...step, status: 'running' } });
    try {
      const result = await this.data.run(call.name, call.input, turn);
      turn.emit({ type: 'step', data: { ...step, status: 'done' } });
      return { callId: call.id, content: JSON.stringify(result), isError: false };
    } catch (error) {
      this.logger.warn(`Tool ${call.name} failed: ${String(error)}`);
      turn.emit({ type: 'step', data: { ...step, status: 'error' } });
      if (error instanceof z.ZodError) return fail(z.prettifyError(error));
      return fail(error instanceof ApiException ? error.message : 'The tool failed');
    }
  }
}
