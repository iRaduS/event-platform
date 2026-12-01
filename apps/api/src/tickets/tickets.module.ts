import { Module } from '@nestjs/common';
import { ThemesModule } from '../themes/themes.module.js';
import { TicketsController } from './tickets.controller.js';
import { TicketsRepository } from './tickets.repository.js';
import { TicketsService } from './tickets.service.js';

@Module({
  imports: [ThemesModule],
  controllers: [TicketsController],
  providers: [TicketsRepository, TicketsService],
})
export class TicketsModule {}
