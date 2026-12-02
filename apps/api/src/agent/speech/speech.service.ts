import { createHash } from 'node:crypto';
import { ElevenLabsClient, ElevenLabsError } from '@elevenlabs/elevenlabs-js';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NovaBudget } from '../../budget/nova-budget.js';
import type { Env } from '../../config/env.schema.js';
import { ApiException } from '../../errors/api.exception.js';
import { SpeechCache } from './speech-cache.js';

/** `audio/mpeg`, the contract's AGENT_SPEECH_CONTENT_TYPE. */
const OUTPUT_FORMAT = 'mp3_44100_128';
const UPSTREAM_TIMEOUT_S = 10;

export type SpeechAudio =
  | { kind: 'cached'; audio: Buffer }
  | { kind: 'stream'; stream: ReadableStream<Uint8Array>; remember: (audio: Buffer) => void };

interface Voice {
  client: ElevenLabsClient;
  voiceId: string;
  model: string | undefined;
}

/**
 * Nova's voice through ElevenLabs. The key, voice and model stay on the server; without a key or
 * voice the route answers 204 and the browser speaks with speechSynthesis instead.
 */
@Injectable()
export class SpeechService {
  private readonly logger = new Logger(SpeechService.name);
  private readonly voice: Voice | null;
  private readonly cache = new SpeechCache();

  constructor(
    config: ConfigService<Env, true>,
    private readonly budget: NovaBudget,
  ) {
    const apiKey = config.get('ELEVENLABS_API_KEY', { infer: true });
    const voiceId = config.get('ELEVENLABS_VOICE_ID', { infer: true });
    const model = config.get('ELEVENLABS_MODEL', { infer: true });
    if (apiKey === undefined || voiceId === undefined) {
      const missing = apiKey === undefined ? 'ELEVENLABS_API_KEY' : 'ELEVENLABS_VOICE_ID';
      this.logger.log(`Nova's voice uses the browser's speech synthesis: ${missing} is not set`);
      this.voice = null;
      return;
    }
    const client = new ElevenLabsClient({
      apiKey,
      maxRetries: 1,
      timeoutInSeconds: UPSTREAM_TIMEOUT_S,
    });
    this.voice = { client, voiceId, model };
    this.logger.log("Nova's voice uses ElevenLabs");
  }

  /**
   * Null when no voice is configured or the clips this address or the day may have are spent.
   * Rejects with service_unavailable, never the upstream body.
   */
  async speak(
    text: string,
    clientIp: string | undefined,
    signal: AbortSignal,
  ): Promise<SpeechAudio | null> {
    if (!this.voice) return null;
    const { client, voiceId, model } = this.voice;
    const key = createHash('sha256')
      .update(JSON.stringify([voiceId, model, text]))
      .digest('hex');
    const cached = this.cache.get(key);
    if (cached) return { kind: 'cached', audio: cached };
    if (!(await this.budget.allowVoiceClip(clientIp))) return null;
    try {
      const stream = await client.textToSpeech.stream(
        voiceId,
        { text, outputFormat: OUTPUT_FORMAT, ...(model === undefined ? {} : { modelId: model }) },
        { abortSignal: signal },
      );
      return {
        kind: 'stream',
        stream,
        remember: (audio) => {
          this.cache.set(key, audio);
        },
      };
    } catch (error) {
      const status = error instanceof ElevenLabsError ? String(error.statusCode) : 'no answer';
      this.logger.warn(`ElevenLabs failed (${status}); the client falls back to speechSynthesis`);
      throw new ApiException('service_unavailable', "Nova's voice is unavailable");
    }
  }
}
