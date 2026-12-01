import type { Ticket } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { toVenueIso } from '../common/venue-time.js';
import { ApiException } from '../errors/api.exception.js';
import { ThemeResolver } from '../themes/theme-resolver.js';
import { TicketsRepository } from './tickets.repository.js';

/**
 * The live ticket, in its event's theme. Ticket ids are random UUIDs and the page is meant to be
 * shared with the named holder, so it is readable by id without the buyer's session.
 */
@Injectable()
export class TicketsService {
  constructor(
    private readonly tickets: TicketsRepository,
    private readonly themes: ThemeResolver,
  ) {}

  async get(ticketId: string): Promise<Ticket> {
    const row = await this.tickets.findById(ticketId);
    if (!row) throw new ApiException('not_found', `No ticket with id ${ticketId}`);
    const { event, eventTheme, organizerTheme, ...ticket } = row;
    return {
      ...ticket,
      event: { ...event, startsAt: toVenueIso(event.startsAt), endsAt: toVenueIso(event.endsAt) },
      theme: this.themes.resolve(eventTheme, organizerTheme),
    };
  }
}
