import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type {
  BetaContentBlock,
  BetaMessage,
  BetaMessageParam,
  BetaOutputConfig,
  BetaTextBlockParam,
  BetaTool,
  MessageCreateParamsBase,
} from '@anthropic-ai/sdk/resources/beta/messages/messages';
import type { LlmSettings } from './llm-config.js';
import {
  type LlmChat,
  type LlmChatRequest,
  type LlmObjectRequest,
  type LlmProvider,
  type LlmToolCall,
  type LlmToolResult,
  LlmUnusableAnswerError,
} from './llm-provider.js';
import { toChatHistory } from './chat-history.js';

const MAX_TOKENS = 4096;

/**
 * Low effort keeps a turn inside Nova's 8 s budget. A policy decline is re-run server-side on
 * the model Anthropic recommends for its category (`fallbacks: 'default'`), not shown as a refusal.
 */
const EFFORT: BetaOutputConfig = { effort: 'low' };
const SHARED_PARAMS: Pick<MessageCreateParamsBase, 'output_config' | 'betas' | 'fallbacks'> = {
  output_config: EFFORT,
  betas: ['server-side-fallback-2026-07-01'],
  fallbacks: 'default',
};

/**
 * After a mid-output fallback, blocks before the last `fallback` block other than text must not
 * be echoed back (the fallback block itself stays where it was).
 */
function echoable(content: BetaContentBlock[]): BetaContentBlock[] {
  const boundary = content.findLastIndex((block) => block.type === 'fallback');
  if (boundary < 0) return content;
  return content.filter((block, index) => index >= boundary || block.type === 'text');
}

function assertUsable(message: BetaMessage): void {
  if (message.stop_reason === 'refusal') throw new LlmUnusableAnswerError('The model declined');
  if (message.stop_reason === 'max_tokens') throw new LlmUnusableAnswerError('Answer cut off');
}

class AnthropicChat implements LlmChat {
  private readonly messages: BetaMessageParam[];
  private readonly system: BetaTextBlockParam[];
  private readonly tools: BetaTool[];

  constructor(
    private readonly client: Anthropic,
    private readonly model: string,
    request: LlmChatRequest,
  ) {
    this.system = [
      { type: 'text', text: request.instructions, cache_control: { type: 'ephemeral' } },
      { type: 'text', text: request.context },
    ];
    this.tools = request.tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: { type: 'object', ...tool.inputSchema },
    }));
    this.messages = [...toChatHistory(request.history), { role: 'user', content: request.message }];
  }

  async next(onText: (delta: string) => void, signal: AbortSignal): Promise<LlmToolCall[]> {
    const stream = this.client.beta.messages.stream(
      {
        ...SHARED_PARAMS,
        model: this.model,
        max_tokens: MAX_TOKENS,
        system: this.system,
        tools: this.tools,
        messages: this.messages,
        // Caches the growing conversation, so each tool round re-reads the previous one.
        cache_control: { type: 'ephemeral' },
      },
      { signal },
    );
    stream.on('text', (delta) => {
      onText(delta);
    });
    const message = await stream.finalMessage();
    assertUsable(message);
    this.messages.push({ role: 'assistant', content: echoable(message.content) });
    return message.content.flatMap((block) =>
      block.type === 'tool_use' ? [{ id: block.id, name: block.name, input: block.input }] : [],
    );
  }

  addToolResults(results: readonly LlmToolResult[]): void {
    this.messages.push({
      role: 'user',
      content: results.map((result) => ({
        type: 'tool_result',
        tool_use_id: result.callId,
        content: result.content,
        is_error: result.isError,
      })),
    });
  }
}

export class AnthropicProvider implements LlmProvider {
  readonly name = 'anthropic';
  private readonly client: Anthropic;
  private readonly model: string;

  constructor(settings: LlmSettings) {
    // One retry at most: Nova's turn budget has no room for the SDK's default two.
    this.client = new Anthropic({ apiKey: settings.apiKey, maxRetries: 1 });
    this.model = settings.model;
  }

  startChat(request: LlmChatRequest): LlmChat {
    return new AnthropicChat(this.client, this.model, request);
  }

  async generateObject<T>(request: LlmObjectRequest<T>): Promise<T> {
    const message = await this.client.beta.messages.parse(
      {
        ...SHARED_PARAMS,
        model: this.model,
        max_tokens: MAX_TOKENS,
        system: request.system,
        messages: [{ role: 'user', content: request.prompt }],
        output_config: { ...EFFORT, format: betaZodOutputFormat(request.schema) },
      },
      { signal: request.signal },
    );
    assertUsable(message);
    if (message.parsed_output === null) throw new LlmUnusableAnswerError('No structured output');
    return message.parsed_output;
  }
}
