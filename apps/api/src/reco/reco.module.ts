import { Module } from '@nestjs/common';
import { MlModule } from '../ml/ml.module.js';
import { PassportEventsModule } from '../passport-events/passport-events.module.js';
import { FallbackRanker } from './fallback-ranker.js';
import { RecoController } from './reco.controller.js';
import { RecoService } from './reco.service.js';

/** POST /reco: a proxy to ml, with a tag ranking of its own when ml is slow or down. */
@Module({
  imports: [MlModule, PassportEventsModule],
  controllers: [RecoController],
  providers: [FallbackRanker, RecoService],
  exports: [RecoService],
})
export class RecoModule {}
