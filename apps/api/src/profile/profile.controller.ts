import {
  type InteractionRequest,
  interactionRequestSchema,
  type Profile,
  profileRequestSchema,
} from '@eps/contracts';
import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { SessionId } from '../session/session-id.decorator.js';
import { ProfileService } from './profile.service.js';

@Controller()
export class ProfileController {
  constructor(private readonly profiles: ProfileService) {}

  @Post('profile')
  @HttpCode(HttpStatus.OK)
  save(
    @SessionId() sessionId: string,
    @Body({ schema: profileRequestSchema }) profile: Profile,
  ): Promise<Profile> {
    return this.profiles.save(sessionId, profile);
  }

  @Post('interactions')
  @HttpCode(HttpStatus.NO_CONTENT)
  recordInteraction(
    @SessionId() sessionId: string,
    @Body({ schema: interactionRequestSchema }) interaction: InteractionRequest,
  ): Promise<void> {
    return this.profiles.recordInteraction(sessionId, interaction);
  }
}
