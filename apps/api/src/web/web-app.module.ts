import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { API_PREFIX } from '@eps/contracts';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import type { Env } from '../config/env.schema.js';

/** The SPA fallback must never answer for the API, or unknown API routes would get HTML. */
const API_ROUTES = new RegExp(`^${API_PREFIX}(/|$)`);

/** Serves the built web app with an SPA fallback. In dev the Vite server does this instead. */
@Module({
  imports: [
    ServeStaticModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const rootPath = config.get('WEB_DIST_DIR', { infer: true });
        return existsSync(join(rootPath, 'index.html')) ? [{ rootPath, exclude: API_ROUTES }] : [];
      },
    }),
  ],
})
export class WebAppModule {}
