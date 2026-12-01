import {
  type CatalogEvent,
  type EventListResponse,
  type EventParams,
  eventParamsSchema,
} from '@eps/contracts';
import { Controller, Get, Param } from '@nestjs/common';
import { CatalogService } from './catalog.service.js';

/** No filters and no pagination: the catalog is 17 events. */
@Controller('events')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  list(): Promise<EventListResponse> {
    return this.catalog.list();
  }

  @Get(':id')
  get(@Param({ schema: eventParamsSchema }) { id }: EventParams): Promise<CatalogEvent> {
    return this.catalog.get(id);
  }
}
