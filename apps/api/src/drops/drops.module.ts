import { type MiddlewareConsumer, Module, type NestModule, RequestMethod } from '@nestjs/common';
import { DropTokenSigner } from './drop-token.signer.js';
import { DropsController } from './drops.controller.js';
import { DropsService } from './drops.service.js';
import { HoldResponseCounter } from './hold-response-counter.js';
import { HoldResponseCounterMiddleware } from './hold-response-counter.middleware.js';
import { TierFlagsCache } from './tier-flags.cache.js';

/** Drop tokens, tier drop flags, Drop Lab stats and the count of POST /holds answers. */
@Module({
  controllers: [DropsController],
  providers: [DropTokenSigner, TierFlagsCache, DropsService, HoldResponseCounter],
  exports: [DropTokenSigner, TierFlagsCache],
})
export class DropsModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer
      .apply(HoldResponseCounterMiddleware)
      .forRoutes({ path: 'holds', method: RequestMethod.POST });
  }
}
