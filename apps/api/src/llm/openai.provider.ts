import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import type {
  ChatCompletionFunctionTool,
  ChatCompletionMessage,
  ChatCompletionMessageParam,
} from 'openai/resources/chat/completions';
import type { ReasoningEffort } from 'openai/resources/shared';
import { toChatHistory } from './chat-history.js';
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

function parseArguments(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    // The loop validates every input and answers the model with an error result.
    return raw;
  }
}

function toToolCalls(message: ChatCompletionMessage): LlmToolCall[] {
  return (message.tool_calls ?? []).flatMap((call) =>
    call.type === 'function'
      ? [{ id: call.id, name: call.function.name, input: parseArguments(call.function.arguments) }]
      : [],
  );
}

/** Sent with every request; `reasoning_effort` only when configured. */
interface ModelParams {
  model: string;
  reasoning_effort?: ReasoningEffort;
}

/** Chat Completions with tools: the API that OpenAI-compatible endpoints implement most widely. */
class OpenAiChat implements LlmChat {
  private readonly messages: ChatCompletionMessageParam[];
  private readonly tools: ChatCompletionFunctionTool[];

  constructor(
    private readonly client: OpenAI,
    private readonly modelParams: ModelParams,
    request: LlmChatRequest,
  ) {
    this.tools = request.tools.map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: { type: 'object', ...tool.inputSchema },
      },
    }));
    this.messages = [
      { role: 'system', content: `${request.instructions}\n\n${request.context}` },
      ...toChatHistory(request.history),
      { role: 'user', content: request.message },
    ];
  }

  async next(onText: (delta: string) => void, signal: AbortSignal): Promise<LlmToolCall[]> {
    const stream = this.client.chat.completions.stream(
      { ...this.modelParams, messages: this.messages, tools: this.tools },
      { signal },
    );
    stream.on('content.delta', ({ delta }) => {
      onText(delta);
    });
    const completion = await stream.finalChatCompletion();
    const choice = completion.choices[0];
    if (!choice || choice.finish_reason === 'length' || choice.message.refusal) {
      throw new LlmUnusableAnswerError('No usable answer');
    }
    const { content, tool_calls } = choice.message;
    this.messages.push(
      tool_calls?.length
        ? { role: 'assistant', content, tool_calls }
        : { role: 'assistant', content },
    );
    return toToolCalls(choice.message);
  }

  addToolResults(results: readonly LlmToolResult[]): void {
    for (const result of results) {
      const content = result.isError ? `Error: ${result.content}` : result.content;
      this.messages.push({ role: 'tool', tool_call_id: result.callId, content });
    }
  }
}

export class OpenAiProvider implements LlmProvider {
  readonly name = 'openai';
  private readonly client: OpenAI;
  private readonly modelParams: ModelParams;

  constructor(settings: LlmSettings) {
    this.client = new OpenAI({
      apiKey: settings.apiKey,
      baseURL: settings.baseUrl,
      // One retry at most: Nova's turn budget has no room for the SDK's default two.
      maxRetries: 1,
    });
    const effort = settings.reasoningEffort;
    this.modelParams = {
      model: settings.model,
      ...(effort === undefined ? {} : { reasoning_effort: effort }),
    };
  }

  startChat(request: LlmChatRequest): LlmChat {
    return new OpenAiChat(this.client, this.modelParams, request);
  }

  async generateObject<T>(request: LlmObjectRequest<T>): Promise<T> {
    const completion = await this.client.chat.completions.parse(
      {
        ...this.modelParams,
        messages: [
          { role: 'system', content: request.system },
          { role: 'user', content: request.prompt },
        ],
        response_format: zodResponseFormat(request.schema, request.name),
      },
      { signal: request.signal },
    );
    const parsed = completion.choices[0]?.message.parsed;
    if (parsed === null || parsed === undefined) {
      throw new LlmUnusableAnswerError('No structured output');
    }
    return parsed;
  }
}
