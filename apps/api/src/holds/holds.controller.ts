import {
  type Hold,
  type HoldCreateRequest,
  holdCreateRequestSchema,
  type HoldParams,
  holdParamsSchema,
} from '@eps/contracts';
import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Ip,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { SessionId } from '../session/session-id.decorator.js';
import { HoldsService } from './holds.service.js';

/** Ten-minute holds, owned by the session that made them. Rate-limited per session and IP. */
@Controller('holds')
@UseGuards(ThrottlerGuard)
export class HoldsController {
  constructor(private readonly holds: HoldsService) {}

  @Post()
  create(
    @SessionId() sessionId: string,
    @Ip() clientIp: string | undefined,
    @Body({ schema: holdCreateRequestSchema }) request: HoldCreateRequest,
  ): Promise<Hold> {
    return this.holds.create(sessionId, clientIp, request);
  }

  @Post(':id/extend')
  @HttpCode(HttpStatus.OK)
  extend(
    @SessionId() sessionId: string,
    @Param({ schema: holdParamsSchema }) { id }: HoldParams,
  ): Promise<Hold> {
    return this.holds.extend(sessionId, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  release(
    @SessionId() sessionId: string,
    @Param({ schema: holdParamsSchema }) { id }: HoldParams,
  ): Promise<void> {
    return this.holds.release(sessionId, id);
  }
}
