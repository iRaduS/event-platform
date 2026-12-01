// `make seed`: upserts data/generated/ into Postgres from inside the api container.
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppConfigModule } from '../config/app-config.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { SeedModule } from './seed.module.js';
import { SeedService } from './seed.service.js';

@Module({ imports: [AppConfigModule, DatabaseModule, SeedModule] })
class SeedCliModule {}

const app = await NestFactory.createApplicationContext(SeedCliModule);
try {
  await app.get(SeedService).seed({ onlyIfEmpty: false });
} finally {
  await app.close();
}
