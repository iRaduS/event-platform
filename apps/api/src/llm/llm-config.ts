import type { Env } from '../config/env.schema.js';
import type { LlmProviderName } from './llm-provider.js';

export interface LlmSettings {
  provider: LlmProviderName;
  model: string;
  apiKey: string;
  baseUrl: string | undefined;
  reasoningEffort: Env['LLM_REASONING_EFFORT'];
}

export type LlmConfigResult = { live: LlmSettings } | { demoReason: string };

const KEY_VARIABLE: Record<LlmProviderName, 'ANTHROPIC_API_KEY' | 'OPENAI_API_KEY'> = {
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
};

type LlmEnv = Pick<
  Env,
  | 'LLM_PROVIDER'
  | 'LLM_MODEL'
  | 'LLM_BASE_URL'
  | 'LLM_REASONING_EFFORT'
  | 'ANTHROPIC_API_KEY'
  | 'OPENAI_API_KEY'
>;

/** Live only with both a key for the chosen provider and LLM_MODEL; the model id is never in code. */
export function resolveLlmConfig(env: LlmEnv): LlmConfigResult {
  const provider = env.LLM_PROVIDER;
  const keyVariable = KEY_VARIABLE[provider];
  const apiKey = env[keyVariable];
  if (apiKey === undefined) return { demoReason: `${keyVariable} is not set` };
  if (env.LLM_MODEL === undefined) return { demoReason: 'LLM_MODEL is not set' };
  // Both apply to the OpenAI SDK only. LLM_BASE_URL points it at a compatible endpoint
  // (Ollama, OpenRouter, Groq).
  const openai = provider === 'openai';
  return {
    live: {
      provider,
      model: env.LLM_MODEL,
      apiKey,
      baseUrl: openai ? env.LLM_BASE_URL : undefined,
      reasoningEffort: openai ? env.LLM_REASONING_EFFORT : undefined,
    },
  };
}
