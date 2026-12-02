import type { CatalogEvent, EventListResponse } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { ApiException } from '../errors/api.exception.js';
import { ThemeResolver } from '../themes/theme-resolver.js';
import { CatalogCache } from './catalog.cache.js';
import { CatalogRepository, type EventWithTiers } from './catalog.repository.js';
import { toCatalogEvent } from './event.mapper.js';

@Injectable()
export class CatalogService {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly themes: ThemeResolver,
    private readonly cache: CatalogCache,
  ) {}

  list(): Promise<EventListResponse> {
    return this.cache.list(async () => {
      const rows = await this.catalog.findAll();
      return { items: rows.map((row) => this.toEvent(row)) };
    });
  }

  get(id: string): Promise<CatalogEvent> {
    return this.cache.event(id, async () => {
      const row = await this.catalog.findById(id);
      if (!row) throw new ApiException('not_found', `No event with id ${id}`);
      return this.toEvent(row);
    });
  }

  private toEvent(row: EventWithTiers): CatalogEvent {
    return toCatalogEvent(row, this.themes.resolve(row.theme, row.organizer.theme));
  }
}
