import { Module } from '@nestjs/common';
import { PassportEventsService } from './passport-events.service.js';

@Module({
  providers: [PassportEventsService],
  exports: [PassportEventsService],
})
export class PassportEventsModule {}
