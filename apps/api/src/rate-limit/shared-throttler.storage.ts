import type { OnApplicationShutdown } from '@nestjs/common';
import { type ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';
import type { SharedStore } from '../shared-state/shared-store.js';

/** The record type, which the package does not export by name. */
type ThrottlerStorageRecord = Awaited<ReturnType<ThrottlerStorage['increment']>>;

/**
 * The throttler's counters on the shared store, so every api instance counts the same visitor
 * together: a fixed window per key, opened by the first hit, blocking until it ends. Without
 * Redis, or while it is unreachable, this process counts on its own, as the throttler does.
 */
export class SharedThrottlerStorage implements ThrottlerStorage, OnApplicationShutdown {
  private readonly local = new ThrottlerStorageService();

  constructor(private readonly store: SharedStore) {}

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageRecord> {
    if (!this.store.shared) {
      return this.local.increment(key, ttl, limit, blockDuration, throttlerName);
    }
    try {
      const { count, ttlMs } = await this.store.increment(`throttle:${key}`, ttl);
      const secondsLeft = Math.max(1, Math.ceil(ttlMs / 1000));
      const isBlocked = count > limit;
      return {
        totalHits: count,
        timeToExpire: secondsLeft,
        isBlocked,
        timeToBlockExpire: isBlocked ? secondsLeft : 0,
      };
    } catch {
      // Redis is down: each instance enforces the limits on its own until it is back.
      return this.local.increment(key, ttl, limit, blockDuration, throttlerName);
    }
  }

  onApplicationShutdown(): void {
    this.local.onApplicationShutdown();
  }
}
