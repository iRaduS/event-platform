import { Module } from '@nestjs/common';
import { PassportEventsService } from './passport-events.service.js';
import { PassportController } from './passport.controller.js';

/** GET /passport, and the stamp writer the earning features share. */
@Module({
  controllers: [PassportController],
  providers: [PassportEventsService],
  exports: [PassportEventsService],
})
export class PassportEventsModule {}
