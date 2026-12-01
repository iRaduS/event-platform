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
      this.logger.error('Expiry sweep failed; the next one retries', error);
    }
  }
}
