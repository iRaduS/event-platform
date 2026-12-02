import {
  type AgentStreamEvent,
  agentStreamEventSchema,
  type AgentStreamRequest,
  apiRoutes,
} from '@eps/contracts';
import { readSse } from './sse';

/** The server gives up on the provider after 8 s and answers from its script; allow for that. */
const SILENCE_LIMIT_MS = 12_000;

export class NovaOfflineError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = 'NovaOfflineError';
  }
}

/**
 * POST /agent/stream and hand each validated SSE message to `onEvent`, in order. Rejects with
 * NovaOfflineError when the stream fails, stalls or ends without `done`; with the signal's
 * AbortError when the caller aborts (unmount or a new question).
 */
export async function streamAgent(
  request: AgentStreamRequest,
  signal: AbortSignal,
  onEvent: (event: AgentStreamEvent) => Promise<void> | void,
): Promise<void> {
  const silence = new AbortController();
  const both = AbortSignal.any([signal, silence.signal]);
  let timer = setTimeout(() => {
    silence.abort();
  }, SILENCE_LIMIT_MS);
  const heard = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      silence.abort();
    }, SILENCE_LIMIT_MS);
  };

  try {
    const response = await fetch(apiRoutes.agentStream.path, {
      method: 'POST',
      signal: both,
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(request),
    });
    if (!response.ok || !response.body) throw new NovaOfflineError(`HTTP ${response.status}`);
    for await (const message of readSse(response.body)) {
      heard();
      const parsed = agentStreamEventSchema.safeParse({
        type: message.event,
        data: JSON.parse(message.data) as unknown,
      });
      if (!parsed.success) continue;
      await onEvent(parsed.data);
      if (parsed.data.type === 'done') return;
    }
    throw new NovaOfflineError('Stream ended without done');
  } catch (error) {
    if (signal.aborted) throw error;
    if (error instanceof NovaOfflineError) throw error;
    throw new NovaOfflineError(silence.signal.aborted ? 'Timed out' : String(error));
  } finally {
    clearTimeout(timer);
  }
}
