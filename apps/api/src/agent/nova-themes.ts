import type { Theme } from '@eps/contracts';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CatalogService } from '../catalog/catalog.service.js';
import type { Env } from '../config/env.schema.js';
import { loadBuiltinThemes } from '../themes/seed-themes.js';

/** Nova speaks in the open event's theme; during discovery, in NIBIRU's. */
@Injectable()
export class NovaThemes implements OnModuleInit {
  private discovery: Theme | undefined;

  constructor(
    private readonly catalog: CatalogService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async onModuleInit(): Promise<void> {
    const themes = await loadBuiltinThemes(this.config.get('DATA_DIR', { infer: true }));
    this.discovery = themes.nibiru;
  }

  async forContext(eventId: string | undefined): Promise<Theme> {
    if (eventId !== undefined) {
      const event = await this.catalog.get(eventId).catch(() => undefined);
      if (event) return event.theme;
    }
    if (!this.discovery) throw new Error('NovaThemes used before init');
    return this.discovery;
  }
}
