import type { AgentHistoryItem } from '@eps/contracts';
import type { z } from 'zod';

export type LlmProviderName = 'anthropic' | 'openai';

/** A tool the model may call; `inputSchema` is JSON Schema. */
export interface LlmToolSpec {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface LlmToolCall {
  id: string;
  name: string;
  /** Parsed JSON as the model sent it: validate before use. */
  input: unknown;
}

export interface LlmToolResult {
  callId: string;
  content: string;
  isError: boolean;
}

export interface LlmChatRequest {
  /** Stable across requests (persona, rules, catalog): providers may cache it. */
  instructions: string;
  /** Changes per request (route, cart): sent after the instructions. */
  context: string;
  history: readonly AgentHistoryItem[];
  message: string;
  tools: readonly LlmToolSpec[];
}

/** One conversation in the provider's own message format. */
export interface LlmChat {
  /** Runs one model turn, streaming its text; resolves with the tool calls it asked for. */
  next(onText: (delta: string) => void, signal: AbortSignal): Promise<LlmToolCall[]>;
  addToolResults(results: readonly LlmToolResult[]): void;
}

export interface LlmObjectRequest<T> {
  name: string;
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  signal: AbortSignal;
}

/** The port both Nova and the Organizer Studio generator use; adapters wrap each official SDK. */
export interface LlmProvider {
  readonly name: LlmProviderName;
  startChat(request: LlmChatRequest): LlmChat;
  /** Structured output, validated against `schema`; rejects when the model gives none. */
  generateObject<T>(request: LlmObjectRequest<T>): Promise<T>;
}

/** Injection token: `LlmProvider | null`, null meaning demo mode. */
export const LLM_PROVIDER = Symbol('LLM_PROVIDER');

/** The model declined or stopped before a usable answer. */
export class LlmUnusableAnswerError extends Error {}
