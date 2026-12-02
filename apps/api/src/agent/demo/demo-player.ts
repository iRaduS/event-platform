import { setTimeout as pause } from 'node:timers/promises';
import { type UiToolCall, uiToolCallSchema } from '@eps/contracts';
import { type AgentTurn, uiCallKey } from '../agent-turn.js';
import type { DemoFacts } from './demo-facts.js';
import type { DemoScript, DemoScriptEvent } from './demo-script.js';
import { fillTemplate } from './fill-template.js';

/** Pauses between events, so the interface can animate each one. */
const STEP_MS = 450;
const UI_MS = 700;
const TEXT_CHUNK_MS = 35;
const WORDS_PER_CHUNK = 3;

function applies(event: DemoScriptEvent, facts: DemoFacts): boolean {
  return (event.when ?? []).every((condition) => facts.conditions.has(condition));
}

function textChunks(text: string): string[] {
  const words = text.split(/(?<=\s)/);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += WORDS_PER_CHUNK) {
    chunks.push(words.slice(i, i + WORDS_PER_CHUNK).join(''));
  }
  return chunks;
}

function uiCall(
  event: Extract<DemoScriptEvent, { type: 'ui' }>,
  turn: AgentTurn,
  facts: DemoFacts,
): UiToolCall {
  const { locale } = turn.request;
  const args = Object.fromEntries(
    Object.entries(event.args).map(([key, value]) => {
      const filled = fillTemplate(typeof value === 'string' ? value : value[locale], facts.vars);
      return [key, key === 'qty' ? Number(filled) : filled];
    }),
  );
  return uiToolCallSchema.parse({ tool: event.tool, args });
}

/**
 * Plays a script on the turn's stream. `skip` holds UI actions a failed live attempt already
 * showed, so the scripted route does not, for instance, add the same tickets twice.
 */
export async function playDemoScript(
  script: DemoScript,
  facts: DemoFacts,
  turn: AgentTurn,
  skip: ReadonlySet<string> = new Set(),
): Promise<void> {
  const { locale } = turn.request;
  const { signal } = turn;
  for (const event of script.events) {
    if (!applies(event, facts)) continue;
    switch (event.type) {
      case 'step': {
        const step = { id: event.id, label: fillTemplate(event.label[locale], facts.vars) };
        turn.emit({ type: 'step', data: { ...step, status: 'running' } });
        await pause(STEP_MS, undefined, { signal });
        turn.emit({ type: 'step', data: { ...step, status: 'done' } });
        break;
      }
      case 'ui': {
        const call = uiCall(event, turn, facts);
        if (skip.has(uiCallKey(call))) break;
        turn.emit({ type: 'ui', data: call });
        await pause(UI_MS, undefined, { signal });
        break;
      }
      case 'text':
        for (const delta of textChunks(fillTemplate(event.text[locale], facts.vars))) {
          turn.emit({ type: 'text', data: { delta } });
          await pause(TEXT_CHUNK_MS, undefined, { signal });
        }
        break;
    }
  }
}
