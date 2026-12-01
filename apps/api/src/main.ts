import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.schema.js';
import { ApiErrorFilter } from './errors/api-error.filter.js';
import { createValidationPipe } from './errors/validation-pipe.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
app.disable('x-powered-by');
app.setGlobalPrefix('api');
app.useGlobalPipes(createValidationPipe());
app.useGlobalFilters(new ApiErrorFilter());
app.enableShutdownHooks();

const port = app.get<ConfigService<Env, true>>(ConfigService).get('PORT', { infer: true });
await app.listen(port, '0.0.0.0');
