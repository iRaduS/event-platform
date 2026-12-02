import type { AgentStreamEvent, UiToolCall } from '@eps/contracts';

export interface Timed {
  /** Pause before this message, in ms. */
  after: number;
  event: AgentStreamEvent;
}

const STEP_MS = 650;
const UI_MS = 900;
const WORD_MS = 45;

/** Builds a scripted turn: steps that run then tick, UI calls, a streamed answer, done. */
export class Script {
  readonly events: Timed[] = [];
  private stepCount = 0;

  step(label: string): this {
    const id = `s${String((this.stepCount += 1))}`;
    this.events.push({
      after: 150,
      event: { type: 'step', data: { id, label, status: 'running' } },
    });
    this.events.push({
      after: STEP_MS,
      event: { type: 'step', data: { id, label, status: 'done' } },
    });
    return this;
  }

  steps(labels: readonly string[]): this {
    for (const label of labels) this.step(label);
    return this;
  }

  ui(call: UiToolCall, after = UI_MS): this {
    this.events.push({ after, event: { type: 'ui', data: call } });
    return this;
  }

  say(answer: string): this {
    for (const word of answer.split(' ')) {
      this.events.push({ after: WORD_MS, event: { type: 'text', data: { delta: `${word} ` } } });
    }
    return this;
  }

  done(): Timed[] {
    this.events.push({ after: 200, event: { type: 'done', data: { mode: 'demo' } } });
    return this.events;
  }
}

/** One SSE message as Nest writes it: `event:` then a JSON `data:` line. */
export function toSse({ type, data }: AgentStreamEvent): string {
  return `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
}
