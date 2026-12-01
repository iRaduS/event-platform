import { type RecoRequest, recoRequestSchema, type RecoResponse } from '@eps/contracts';
import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { SessionId } from '../session/session-id.decorator.js';
import { RecoService } from './reco.service.js';

@Controller('reco')
export class RecoController {
  constructor(private readonly reco: RecoService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  recommend(
    @SessionId() sessionId: string,
    @Body({ schema: recoRequestSchema }) request: RecoRequest,
  ): Promise<RecoResponse> {
    return this.reco.recommend(sessionId, request);
  }
}
