import type { LlmChat, LlmToolCall, LlmToolResult } from '../../llm/llm-provider.js';

/** CLAUDE.md: at most 5 tool calls per turn. */
export const MAX_TOOL_CALLS = 5;

const LIMIT_REACHED = 'Tool limit for this answer reached: answer now with what you already know.';

export class ToolBudgetExceededError extends Error {}

/**
 * The provider-agnostic loop: run a model turn, execute the tools it asks for in order, feed the
 * results back, until it answers without tools. Calls past the budget are refused once; a model
 * that keeps asking ends the turn with an error, and the caller falls back to the script.
 */
export async function runToolLoop(
  chat: LlmChat,
  execute: (call: LlmToolCall) => Promise<LlmToolResult>,
  onText: (delta: string) => void,
  signal: AbortSignal,
): Promise<void> {
  let used = 0;
  let refused = false;
  for (;;) {
    const calls = await chat.next(onText, signal);
    if (calls.length === 0) return;
    if (refused) throw new ToolBudgetExceededError('The model kept calling tools past the limit');
    const results: LlmToolResult[] = [];
    for (const call of calls) {
      if (used >= MAX_TOOL_CALLS) {
        refused = true;
        results.push({ callId: call.id, content: LIMIT_REACHED, isError: true });
        continue;
      }
      used += 1;
      signal.throwIfAborted();
      results.push(await execute(call));
    }
    chat.addToolResults(results);
  }
}
