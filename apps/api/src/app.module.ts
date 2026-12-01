import { Module } from '@nestjs/common';
import { CatalogModule } from './catalog/catalog.module.js';
import { AppConfigModule } from './config/app-config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { ProfileModule } from './profile/profile.module.js';
import { RecoModule } from './reco/reco.module.js';
import { SeedModule } from './seed/seed.module.js';
import { SessionModule } from './session/session.module.js';
import { WebAppModule } from './web/web-app.module.js';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    SeedModule,
    SessionModule,
    HealthModule,
    CatalogModule,
    ProfileModule,
    RecoModule,
    WebAppModule,
  ],
})
export class AppModule {}
