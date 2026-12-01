import {
  type Hold,
  type HoldCreateRequest,
  holdCreateRequestSchema,
  type HoldParams,
  holdParamsSchema,
} from '@eps/contracts';
import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { SessionId } from '../session/session-id.decorator.js';
import { HoldsService } from './holds.service.js';

/** Ten-minute holds, owned by the session that made them. */
@Controller('holds')
export class HoldsController {
  constructor(private readonly holds: HoldsService) {}

  @Post()
  create(
    @SessionId() sessionId: string,
    @Body({ schema: holdCreateRequestSchema }) request: HoldCreateRequest,
  ): Promise<Hold> {
    return this.holds.create(sessionId, request);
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
