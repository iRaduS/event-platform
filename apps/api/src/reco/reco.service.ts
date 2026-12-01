import type { RecoRequest, RecoResponse } from '@eps/contracts';
import { Injectable, Logger } from '@nestjs/common';
import { MlClient } from '../ml/ml.client.js';
import { PassportEventsService } from '../passport-events/passport-events.service.js';
import { FallbackRanker } from './fallback-ranker.js';

/** After this, the visitor gets the API's tag ranking rather than a spinner. */
const ML_TIMEOUT_MS = 1_500;

@Injectable()
export class RecoService {
  private readonly logger = new Logger(RecoService.name);

  constructor(
    private readonly ml: MlClient,
    private readonly fallback: FallbackRanker,
    private readonly passport: PassportEventsService,
  ) {}

  /** The first recommendations a session sees earn the "landing" stamp. */
  async recommend(sessionId: string, request: RecoRequest): Promise<RecoResponse> {
    const [response] = await Promise.all([
      this.rank(request),
      this.passport.record(sessionId, 'landing'),
    ]);
    return response;
  }

  private async rank(request: RecoRequest): Promise<RecoResponse> {
    try {
      return { items: await this.ml.recommend(request, ML_TIMEOUT_MS), source: 'ml' };
    } catch (error) {
      this.logger.warn(`ml unavailable, ranking by tags: ${String(error)}`);
      return { items: await this.fallback.rank(request), source: 'fallback' };
    }
  }
}
