import type { PassportResponse } from '@eps/contracts';
import { Controller, Get } from '@nestjs/common';
import { SessionId } from '../session/session-id.decorator.js';
import { PassportEventsService } from './passport-events.service.js';

/** The client only reads the passport; the server writes stamps where they are earned. */
@Controller('passport')
export class PassportController {
  constructor(private readonly passport: PassportEventsService) {}

  @Get()
  show(@SessionId() sessionId: string): Promise<PassportResponse> {
    return this.passport.passport(sessionId);
  }
}
