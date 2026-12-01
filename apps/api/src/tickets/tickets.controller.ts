import { type Ticket, type TicketParams, ticketParamsSchema } from '@eps/contracts';
import { Controller, Get, Param } from '@nestjs/common';
import { TicketsService } from './tickets.service.js';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Get(':id')
  get(@Param({ schema: ticketParamsSchema }) { id }: TicketParams): Promise<Ticket> {
    return this.tickets.get(id);
  }
}
