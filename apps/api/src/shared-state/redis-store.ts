import { Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { createClient } from 'redis';
import { withTimeout } from '../common/with-timeout.js';
import { type Counter, SharedStore } from './shared-store.js';

/** A hung Redis costs a request at most this much before its caller falls back. */
const COMMAND_TIMEOUT_MS = 500;
/** After a failed command the next ones fail at once this long, so a silent Redis costs one timeout. */
const BREAKER_OPEN_MS = 1_000;
const MAX_RECONNECT_DELAY_MS = 2_000;
/** How long the boot waits for the first connection; past it the api starts and falls back. */
const BOOT_WAIT_MS = 3_000;

/**
 * The store on Redis. Commands fail at once while the connection is down (no offline queue)
 * and for a moment after one fails or times out, so callers fall back instead of waiting; the
 * outage and the recovery are logged once each.
 */
export class RedisStore extends SharedStore implements OnModuleInit, OnModuleDestroy {
  readonly shared = true;
  private readonly logger = new Logger(SharedStore.name);
  private readonly client;
  private readonly connecting: Promise<unknown>;
  private down = false;
  /** Until when commands are refused without asking Redis; 0 while Redis answers. */
  private openUntil = 0;

  constructor(url: string) {
    super();
    this.client = createClient({
      url,
      disableOfflineQueue: true,
      socket: {
        connectTimeout: COMMAND_TIMEOUT_MS * 2,
        reconnectStrategy: (retries) => Math.min(100 * 2 ** retries, MAX_RECONNECT_DELAY_MS),
      },
    });
    this.client.on('error', (error: unknown) => {
      this.failed(error);
    });
    this.connecting = this.client.connect().catch((error: unknown) => {
      this.failed(error);
    });
  }

  async onModuleInit(): Promise<void> {
    await withTimeout(this.connecting, BOOT_WAIT_MS).catch(() => undefined);
  }

  get(key: string): Promise<string | null> {
    return this.run(() => this.client.get(key));
  }

  async set(key: string, value: string, ttlMs: number): Promise<void> {
    await this.run(() => this.client.set(key, value, { expiration: { type: 'PX', value: ttlMs } }));
  }

  async setIfAbsent(key: string, value: string): Promise<boolean> {
    const reply = await this.run(() => this.client.set(key, value, { condition: 'NX' }));
    return reply === 'OK';
  }

  async delete(key: string): Promise<void> {
    await this.run(() => this.client.del(key));
  }

  async increment(key: string, ttlMs?: number): Promise<Counter> {
    if (ttlMs === undefined) {
      return { count: await this.run(() => this.client.incr(key)), ttlMs: Infinity };
    }
    // One transaction, so the window opens with the first increment and no counter is left
    // without a TTL.
    const [count, , left] = await this.run(() =>
      this.client.multi().incr(key).pExpire(key, ttlMs, 'NX').pTTL(key).exec(),
    );
    return { count: Number(count), ttlMs: Number(left) };
  }

  async ping(): Promise<boolean> {
    return this.run(() => this.client.ping()).then(
      () => true,
      () => false,
    );
  }

  onModuleDestroy(): void {
    this.client.destroy();
  }

  private async run<T>(command: () => Promise<T>): Promise<T> {
    const now = Date.now();
    if (now < this.openUntil) throw new Error('Redis failed just now; not asking again yet');
    // One command probes a Redis that failed; the others keep failing fast meanwhile.
    if (this.openUntil > 0) this.openUntil = now + BREAKER_OPEN_MS;
    try {
      const reply = await withTimeout(command(), COMMAND_TIMEOUT_MS);
      this.openUntil = 0;
      if (this.down) {
        this.down = false;
        this.logger.log('Redis answers again');
      }
      return reply;
    } catch (error) {
      this.openUntil = Date.now() + BREAKER_OPEN_MS;
      this.failed(error);
      throw error;
    }
  }

  private failed(error: unknown): void {
    if (this.down) return;
    this.down = true;
    this.logger.warn(`Redis is unreachable, falling back until it answers: ${String(error)}`);
  }
}
