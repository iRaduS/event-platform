import { z } from 'zod';
import { localeSchema } from './common.js';

export const AGENT_SPEECH_MAX_CHARS = 500;

/**
 * POST /agent/speech answers 200 with an audio stream of this type, or 204 when no
 * ElevenLabs key is configured and the client falls back to speechSynthesis.
 */
export const AGENT_SPEECH_CONTENT_TYPE = 'audio/mpeg';

export const agentSpeechRequestSchema = z.object({
  text: z.string().trim().min(1).max(AGENT_SPEECH_MAX_CHARS),
  locale: localeSchema,
});

export type AgentSpeechRequest = z.infer<typeof agentSpeechRequestSchema>;
