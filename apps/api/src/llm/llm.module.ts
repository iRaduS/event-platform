import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { AnthropicProvider } from './anthropic.provider.js';
import { resolveLlmConfig } from './llm-config.js';
import { LLM_PROVIDER, type LlmProvider } from './llm-provider.js';
import { OpenAiProvider } from './openai.provider.js';

/** Provides `LLM_PROVIDER`: the configured adapter, or null for demo mode. */
@Module({
  providers: [
    {
      provide: LLM_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): LlmProvider | null => {
        const logger = new Logger('LlmProvider');
        const resolved = resolveLlmConfig({
          LLM_PROVIDER: config.get('LLM_PROVIDER', { infer: true }),
          LLM_MODEL: config.get('LLM_MODEL', { infer: true }),
          LLM_BASE_URL: config.get('LLM_BASE_URL', { infer: true }),
          LLM_REASONING_EFFORT: config.get('LLM_REASONING_EFFORT', { infer: true }),
          ANTHROPIC_API_KEY: config.get('ANTHROPIC_API_KEY', { infer: true }),
          OPENAI_API_KEY: config.get('OPENAI_API_KEY', { infer: true }),
        });
        if ('demoReason' in resolved) {
          logger.log(`Nova and Organizer Studio run in demo mode: ${resolved.demoReason}`);
          return null;
        }
        const { live } = resolved;
        const effort = live.reasoningEffort === undefined ? '' : `, reasoning ${live.reasoningEffort}`;
        logger.log(`Nova and Organizer Studio run live: ${live.provider}, model ${live.model}${effort}`);
        return live.provider === 'anthropic'
          ? new AnthropicProvider(live)
          : new OpenAiProvider(live);
      },
    },
  ],
  exports: [LLM_PROVIDER],
})
export class LlmModule {}
