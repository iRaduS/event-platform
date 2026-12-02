import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InventoryRepository } from './inventory.repository.js';

const SWEEP_INTERVAL_MS = 30_000;

/**
 * Puts the tickets of expired holds back on sale. Safe on every instance at once: the sweep
 * is one statement that releases each hold exactly once.
 */
@Injectable()
export class HoldExpiryJob {
  private readonly logger = new Logger(HoldExpiryJob.name);

  constructor(private readonly inventory: InventoryRepository) {}

  @Interval(SWEEP_INTERVAL_MS)
  async sweep(): Promise<void> {
    try {
      const tickets = await this.inventory.releaseExpired();
      if (tickets > 0) this.logger.log(`Released ${tickets} tickets from expired holds`);
    } catch (error) {
      this.logger.warn(`Expiry sweep failed, retrying tier by tier: ${String(error)}`);
      await this.sweepTierByTier();
    }
  }

  /**
   * One statement covers every tier, so one tier that cannot take its tickets back (a CHECK
   * that fails, say) would hold back them all. Here each tier commits or fails on its own.
   */
  private async sweepTierByTier(): Promise<void> {
    try {
      for (const tierId of await this.inventory.tiersWithExpiredHolds()) {
        try {
          const tickets = await this.inventory.releaseExpired(tierId);
          this.logger.log(`Released ${tickets} tickets from expired holds on tier ${tierId}`);
        } catch (error) {
          this.logger.error(`Expiry sweep failed on tier ${tierId}; its holds stay active`, error);
        }
      }
    } catch (error) {
      this.logger.error('Expiry sweep failed; the next one retries', error);
    }
  }
}
