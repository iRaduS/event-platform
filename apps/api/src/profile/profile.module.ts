import { Module } from '@nestjs/common';
import { PassportEventsModule } from '../passport-events/passport-events.module.js';
import { ProfileController } from './profile.controller.js';
import { ProfileRepository } from './profile.repository.js';
import { ProfileService } from './profile.service.js';

/** POST /profile and POST /interactions: the session's quiz answers and swipe signals. */
@Module({
  imports: [PassportEventsModule],
  controllers: [ProfileController],
  providers: [ProfileRepository, ProfileService],
  exports: [ProfileService],
})
export class ProfileModule {}
