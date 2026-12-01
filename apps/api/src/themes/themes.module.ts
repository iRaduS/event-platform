import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { loadBuiltinThemes } from './seed-themes.js';
import { ThemeResolver } from './theme-resolver.js';

/** The platform theme is read from the seed at boot; organizer themes live in the database. */
@Module({
  providers: [
    {
      provide: ThemeResolver,
      inject: [ConfigService],
      useFactory: async (config: ConfigService<Env, true>) => {
        const themes = await loadBuiltinThemes(config.get('DATA_DIR', { infer: true }));
        return new ThemeResolver(themes.platform);
      },
    },
  ],
  exports: [ThemeResolver],
})
export class ThemesModule {}
