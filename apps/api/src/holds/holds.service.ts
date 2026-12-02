import type { Hold, HoldCreateRequest } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { TierFlagsCache } from '../drops/tier-flags.cache.js';
import { ApiException } from '../errors/api.exception.js';
import { PassportEventsService } from '../passport-events/passport-events.service.js';
import { HoldAdmission } from './hold-admission.js';
import { toHold } from './hold.mapper.js';
import { isUsable, unusableHold } from './hold-state.js';
import { HoldsRepository } from './holds.repository.js';
import { InventoryRepository } from './inventory.repository.js';

@Injectable()
export class HoldsService {
  constructor(
    private readonly holds: HoldsRepository,
    private readonly tiers: TierFlagsCache,
    private readonly inventory: InventoryRepository,
    private readonly admission: HoldAdmission,
    private readonly passport: PassportEventsService,
  ) {}

  async create(
    sessionId: string,
    clientIp: string | undefined,
    request: HoldCreateRequest,
  ): Promise<Hold> {
    const tier = await this.tiers.find(request.tierId);
    if (!tier) throw new ApiException('not_found', `No tier with id ${request.tierId}`);
    await this.admission.admit({ sessionId, clientIp, tier, request });
    const hold = await this.inventory.reserve(tier.id, request.qty, sessionId);
    if (!hold) throw new ApiException('sold_out', 'Not enough tickets left in this tier');
    // Holding tickets for two or more earns the "crew" stamp.
    if (request.qty >= 2) await this.passport.recordAfterPurchaseStep(sessionId, 'crew');
    return toHold(hold);
  }

  async extend(sessionId: string, holdId: string): Promise<Hold> {
    const hold = await this.holds.extend(holdId, sessionId);
    if (hold) return toHold(hold);
    const state = await this.holds.findState(holdId, sessionId);
    if (state && isUsable(state) && state.extended) {
      throw new ApiException('already_extended', 'A hold can be extended only once');
    }
    throw unusableHold(state);
  }

  /** Idempotent: releasing a hold that is already released or expired succeeds. */
  async release(sessionId: string, holdId: string): Promise<void> {
    if (await this.inventory.release(holdId, sessionId)) return;
    const state = await this.holds.findState(holdId, sessionId);
    if (state === undefined || state.status === 'converted') throw unusableHold(state);
  }
}
