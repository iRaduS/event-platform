import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { MemoryStore } from './memory-store.js';
import { RedisStore } from './redis-store.js';
import { SharedStore } from './shared-store.js';

/** The SharedStore every feature uses: Redis with REDIS_URL, else this process's memory. */
@Global()
@Module({
  providers: [
    {
      provide: SharedStore,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): SharedStore => {
        const url = config.get('REDIS_URL', { infer: true });
        const logger = new Logger(SharedStateModule.name);
        if (url === undefined) {
          logger.log('Shared state stays in this process: REDIS_URL is not set');
          return new MemoryStore();
        }
        logger.log('Shared state is in Redis');
        return new RedisStore(url);
      },
    },
  ],
  exports: [SharedStore],
})
export class SharedStateModule {}
