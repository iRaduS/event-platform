import type { CatalogEvent, EventListResponse } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { ApiException } from '../errors/api.exception.js';
import { ThemeResolver } from '../themes/theme-resolver.js';
import { CatalogRepository, type EventWithTiers } from './catalog.repository.js';
import { toCatalogEvent } from './event.mapper.js';

@Injectable()
export class CatalogService {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly themes: ThemeResolver,
  ) {}

  async list(): Promise<EventListResponse> {
    const rows = await this.catalog.findAll();
    return { items: rows.map((row) => this.toEvent(row)) };
  }

  async get(id: string): Promise<CatalogEvent> {
    const row = await this.catalog.findById(id);
    if (!row) throw new ApiException('not_found', `No event with id ${id}`);
    return this.toEvent(row);
  }

  private toEvent(row: EventWithTiers): CatalogEvent {
    return toCatalogEvent(row, this.themes.resolve(row.theme, row.organizer.theme));
  }
}
