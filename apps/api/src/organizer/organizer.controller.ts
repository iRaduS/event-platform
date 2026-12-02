import {
  type OrganizerEventCreateRequest,
  organizerEventCreateRequestSchema,
  type OrganizerEventCreateResponse,
} from '@eps/contracts';
import { Body, Controller, Ip, Post, UseGuards } from '@nestjs/common';
import { StrictRateLimit } from '../rate-limit/rate-limit.module.js';
import { OrganizerKeyGuard } from './organizer-key.guard.js';
import { OrganizerService } from './organizer.service.js';

/**
 * No accounts in this prototype: the route is rate-limited per session and IP, locked by
 * ORGANIZER_KEY when the deployment sets one, and everything it creates is labelled demo.
 */
@Controller('organizer')
@StrictRateLimit()
@UseGuards(OrganizerKeyGuard)
export class OrganizerController {
  constructor(private readonly organizer: OrganizerService) {}

  @Post('events')
  create(
    @Ip() clientIp: string | undefined,
    @Body({ schema: organizerEventCreateRequestSchema }) request: OrganizerEventCreateRequest,
  ): Promise<OrganizerEventCreateResponse> {
    return this.organizer.create(request, clientIp);
  }
}
