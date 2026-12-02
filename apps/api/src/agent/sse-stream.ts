import type { AgentStreamEvent } from '@eps/contracts';
import type { Response } from 'express';

/**
 * Server-Sent Events over a POST response: `event:` carries the type, `data:` the JSON payload.
 * `signal` aborts when the client goes away, so every piece of work can stop with it.
 */
export class SseStream {
  private readonly controller = new AbortController();

  constructor(private readonly res: Response) {
    res.status(200).set({
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      // Stops reverse proxies from buffering the stream.
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders();
    res.on('close', () => {
      this.controller.abort();
    });
  }

  get signal(): AbortSignal {
    return this.controller.signal;
  }

  send(event: AgentStreamEvent): void {
    if (this.signal.aborted || this.res.writableEnded) return;
    this.res.write(`event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`);
  }

  end(): void {
    if (!this.res.writableEnded) this.res.end();
  }
}
