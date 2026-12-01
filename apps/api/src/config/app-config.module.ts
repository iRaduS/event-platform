import { ConfigModule } from '@nestjs/config';
import { envSchema } from './env.schema.js';

/** Validated env for the API and the seed command alike. */
export const AppConfigModule = ConfigModule.forRoot({
  isGlobal: true,
  // In dev the API runs from apps/api; the optional .env lives at the repo root.
  envFilePath: ['.env', '../../.env'],
  validationSchema: envSchema,
});
