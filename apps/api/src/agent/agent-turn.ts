import type { AgentStreamEvent, AgentStreamRequest, UiToolCall } from '@eps/contracts';

/** One question to Nova and the stream its answer goes to. */
export interface AgentTurn {
  sessionId: string;
  /** Nova's per-IP budget counts on it. */
  clientIp: string | undefined;
  request: AgentStreamRequest;
  /** Aborts when the client disconnects. */
  signal: AbortSignal;
  emit: (event: AgentStreamEvent) => void;
}

/** Identifies a UI action, so a scripted fallback does not repeat one already shown. */
export function uiCallKey(call: UiToolCall): string {
  return JSON.stringify([call.tool, call.args]);
}
