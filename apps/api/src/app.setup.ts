import type { NestApplicationOptions } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Env } from './config/env.schema.js';
import { ApiErrorFilter } from './errors/api-error.filter.js';
import { createValidationPipe } from './errors/validation-pipe.js';
import { securityHeaders } from './security/security-headers.js';

/**
 * Creation options for main.ts and the e2e tests. Nest's default parsers include urlencoded,
 * which would let a plain HTML form on another site post a body; configureApp adds JSON only.
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment -- Nest types its options as a class but reads a plain object
export const APP_OPTIONS: NestApplicationOptions = { bodyParser: false };

/** Everything main.ts sets on the app, shared with the e2e tests so they see the same API. */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  app.disable('x-powered-by');
  // First, so every response carries them: static files, body-parser errors and 404s included.
  app.use(securityHeaders(config.get('COOKIE_SECURE', { infer: true })));
  app.useBodyParser('json');
  // Without TRUST_PROXY, X-Forwarded-For is ignored: the rate limits key on the socket address.
  const trustProxy = config.get('TRUST_PROXY', { infer: true });
  if (trustProxy !== undefined) app.set('trust proxy', trustProxy);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new ApiErrorFilter());
}
