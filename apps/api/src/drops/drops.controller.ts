import {
  type DropStatsResponse,
  type DropTokenParams,
  dropTokenParamsSchema,
  type DropTokenResponse,
} from '@eps/contracts';
import { Controller, Get, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { SessionId } from '../session/session-id.decorator.js';
import { DropsService } from './drops.service.js';

@Controller('drops')
export class DropsController {
  constructor(private readonly drops: DropsService) {}

  @Get('stats')
  getStats(): Promise<DropStatsResponse> {
    return this.drops.stats();
  }

  /** Stands in for the waiting room: in production the queue hands out this token. */
  @Post(':tierId/token')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  issueToken(
    @SessionId() sessionId: string,
    @Param({ schema: dropTokenParamsSchema }) { tierId }: DropTokenParams,
  ): Promise<DropTokenResponse> {
    return this.drops.issueToken(sessionId, tierId);
  }
}
