import { type AgentStreamRequest, agentStreamRequestSchema } from '@eps/contracts';
import { Body, Controller, Post, Res, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { SessionId } from '../session/session-id.decorator.js';
import { AgentService } from './agent.service.js';
import { SseStream } from './sse-stream.js';

/** Nova. Rate-limited per session and IP like the other guarded routes. */
@Controller('agent')
@UseGuards(ThrottlerGuard)
export class AgentController {
  constructor(private readonly agent: AgentService) {}

  /** SSE on a POST: validation and rate-limit errors still answer JSON before the stream opens. */
  @Post('stream')
  async stream(
    @SessionId() sessionId: string,
    @Body({ schema: agentStreamRequestSchema }) request: AgentStreamRequest,
    @Res() res: Response,
  ): Promise<void> {
    const sse = new SseStream(res);
    try {
      await this.agent.answer({
        sessionId,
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
}
