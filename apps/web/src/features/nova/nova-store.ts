import type { AgentHistoryItem, AgentStepData, GenerationMode } from '@eps/contracts';
import { create } from 'zustand';

export interface NovaTurn {
  id: string;
  question: string;
  steps: AgentStepData[];
  answer: string;
  state: 'working' | 'done' | 'failed';
  /** `demo` marks a scripted answer, which the tab labels. */
  mode?: GenerationMode;
}

interface NovaState {
  turns: NovaTurn[];
  offline: boolean;
  begin: (id: string, question: string) => void;
  step: (id: string, step: AgentStepData) => void;
  write: (id: string, delta: string) => void;
  finish: (id: string, mode: GenerationMode | undefined) => void;
  fail: (id: string) => void;
}

function patch(turns: NovaTurn[], id: string, change: (turn: NovaTurn) => NovaTurn): NovaTurn[] {
  return turns.map((t) => (t.id === id ? change(t) : t));
}

/** The conversation in this tab; the server keeps no chat history. */
export const useNovaStore = create<NovaState>()((set) => ({
  turns: [],
  offline: false,
  begin: (id, question) => {
    set((s) => ({
      offline: false,
      turns: [...s.turns, { id, question, steps: [], answer: '', state: 'working' }],
    }));
  },
  step: (id, step) => {
    set((s) => ({
      turns: patch(s.turns, id, (t) => {
        const index = t.steps.findIndex((x) => x.id === step.id);
        return { ...t, steps: index === -1 ? [...t.steps, step] : t.steps.with(index, step) };
      }),
    }));
  },
  write: (id, delta) => {
    set((s) => ({ turns: patch(s.turns, id, (t) => ({ ...t, answer: t.answer + delta })) }));
  },
  finish: (id, mode) => {
    set((s) => ({ turns: patch(s.turns, id, (t) => ({ ...t, state: 'done', mode })) }));
  },
  fail: (id) => {
    set((s) => ({ offline: true, turns: patch(s.turns, id, (t) => ({ ...t, state: 'failed' })) }));
  },
}));

const HISTORY_LIMIT = 20;
const TEXT_LIMIT = 2000;

/** Earlier finished turns as the request's `history`. */
export function historyOf(turns: NovaTurn[]): AgentHistoryItem[] {
  return turns
    .filter((t) => t.state === 'done')
    .flatMap((t): AgentHistoryItem[] => [
      { role: 'user', text: t.question.slice(0, TEXT_LIMIT) },
      { role: 'assistant', text: t.answer.slice(0, TEXT_LIMIT) },
    ])
    .slice(-HISTORY_LIMIT);
}
