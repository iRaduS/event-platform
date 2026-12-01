import type { NestExpressApplication } from '@nestjs/platform-express';
import { ApiErrorFilter } from './errors/api-error.filter.js';
import { createValidationPipe } from './errors/validation-pipe.js';

/** Everything main.ts sets on the app, shared with the e2e tests so they see the same API. */
export function configureApp(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.setGlobalPrefix('api');
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new ApiErrorFilter());
}
