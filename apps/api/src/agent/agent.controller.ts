import {
  type AgentSpeechRequest,
  agentSpeechRequestSchema,
  type AgentStreamRequest,
  agentStreamRequestSchema,
} from '@eps/contracts';
import { Body, Controller, Ip, Post, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { StrictRateLimit } from '../rate-limit/rate-limit.module.js';
import { SessionId } from '../session/session-id.decorator.js';
import { AgentService } from './agent.service.js';
import { sendAudio } from './speech/send-audio.js';
import { SpeechService } from './speech/speech.service.js';
import { SseStream } from './sse-stream.js';

/** Nova reads every answer aloud when the person turns the voice on: more than one per question. */
const SPEECH_PER_MINUTE = 20;

/** Nova. Rate-limited per session and IP like the other guarded routes. */
@Controller('agent')
@StrictRateLimit()
export class AgentController {
  constructor(
    private readonly agent: AgentService,
    private readonly speech: SpeechService,
  ) {}

  /** SSE on a POST: validation and rate-limit errors still answer JSON before the stream opens. */
  @Post('stream')
  async stream(
    @SessionId() sessionId: string,
    @Ip() clientIp: string | undefined,
    @Body({ schema: agentStreamRequestSchema }) request: AgentStreamRequest,
    @Res() res: Response,
  ): Promise<void> {
    const sse = new SseStream(res);
    try {
      await this.agent.answer({
        sessionId,
        clientIp,
        request,
        signal: sse.signal,
        emit: (event) => {
          sse.send(event);
        },
      });
    } finally {
      sse.end();
    }
  }

  /** 200 with `audio/mpeg` as it streams in; 204 without an ElevenLabs key or voice. */
  @Post('speech')
  @Throttle({ session: { limit: SPEECH_PER_MINUTE, ttl: 60_000 } })
  async speak(
    @Ip() clientIp: string | undefined,
    @Body({ schema: agentSpeechRequestSchema }) request: AgentSpeechRequest,
    @Res() res: Response,
  ): Promise<void> {
    const gone = new AbortController();
    res.on('close', () => {
      gone.abort();
    });
    const audio = await this.speech.speak(request.text, clientIp, gone.signal);
    if (audio === null) {
      res.status(204).end();
      return;
    }
    await sendAudio(audio, res);
  }
}
