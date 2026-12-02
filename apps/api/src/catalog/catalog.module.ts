import { Module } from '@nestjs/common';
import { ThemesModule } from '../themes/themes.module.js';
import { CatalogCache } from './catalog.cache.js';
import { CatalogController } from './catalog.controller.js';
import { CatalogRepository } from './catalog.repository.js';
import { CatalogService } from './catalog.service.js';

@Module({
  imports: [ThemesModule],
  controllers: [CatalogController],
  providers: [CatalogRepository, CatalogCache, CatalogService],
  exports: [CatalogService, CatalogCache],
})
export class CatalogModule {}
