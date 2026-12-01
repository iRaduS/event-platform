import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config/env.schema.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { SessionModule } from './session/session.module.js';
import { WebAppModule } from './web/web-app.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // In dev the API runs from apps/api; the optional .env lives at the repo root.
      envFilePath: ['.env', '../../.env'],
      validationSchema: envSchema,
    }),
    DatabaseModule,
    SessionModule,
    HealthModule,
    WebAppModule,
  ],
})
export class AppModule {}
