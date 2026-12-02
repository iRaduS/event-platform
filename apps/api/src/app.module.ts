import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AgentModule } from './agent/agent.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { AppConfigModule } from './config/app-config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { DropsModule } from './drops/drops.module.js';
import { HealthModule } from './health/health.module.js';
import { HoldsModule } from './holds/holds.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { OrganizerModule } from './organizer/organizer.module.js';
import { ProfileModule } from './profile/profile.module.js';
import { RateLimitModule } from './rate-limit/rate-limit.module.js';
import { RecoModule } from './reco/reco.module.js';
import { SeedModule } from './seed/seed.module.js';
import { SessionModule } from './session/session.module.js';
import { SharedStateModule } from './shared-state/shared-state.module.js';
import { TicketsModule } from './tickets/tickets.module.js';
import { WeatherModule } from './weather/weather.module.js';
import { WebAppModule } from './web/web-app.module.js';

@Module({
  imports: [
    AppConfigModule,
    SharedStateModule,
    ScheduleModule.forRoot(),
    RateLimitModule,
    DatabaseModule,
    SeedModule,
    SessionModule,
    HealthModule,
    CatalogModule,
    ProfileModule,
    RecoModule,
    HoldsModule,
    OrdersModule,
    TicketsModule,
    DropsModule,
    WeatherModule,
    OrganizerModule,
    AgentModule,
    WebAppModule,
  ],
})
export class AppModule {}
