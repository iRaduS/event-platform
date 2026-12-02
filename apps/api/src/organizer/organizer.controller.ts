import {
  type OrganizerEventCreateRequest,
  organizerEventCreateRequestSchema,
  type OrganizerEventCreateResponse,
} from '@eps/contracts';
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { OrganizerService } from './organizer.service.js';

/**
 * No accounts in this prototype: anyone with a session can create an organizer, so the route is
 * rate-limited per session and IP, and everything it creates is labelled demo.
 */
@Controller('organizer')
@UseGuards(ThrottlerGuard)
export class OrganizerController {
  constructor(private readonly organizer: OrganizerService) {}

  @Post('events')
  create(
    @Body({ schema: organizerEventCreateRequestSchema }) request: OrganizerEventCreateRequest,
  ): Promise<OrganizerEventCreateResponse> {
    return this.organizer.create(request);
  }
}
