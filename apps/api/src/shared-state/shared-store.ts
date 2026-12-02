/** A counter after one increment: its value and the milliseconds left in its window. */
export interface Counter {
  count: number;
  ttlMs: number;
}

/**
 * State the api instances share: counters, flags and short caches, every one with a TTL or
 * cheap to rebuild. Redis when REDIS_URL is set, else the process's own memory (one instance).
 * Every method may reject when Redis is unreachable; each caller decides how to fail.
 */
export abstract class SharedStore {
  /** True for Redis: what is written here is seen by every api instance. */
  abstract readonly shared: boolean;
  abstract get(key: string): Promise<string | null>;
  abstract set(key: string, value: string, ttlMs: number): Promise<void>;
  /** Writes only when the key is free, with no TTL; true when this call wrote it. */
  abstract setIfAbsent(key: string, value: string): Promise<boolean>;
  abstract delete(key: string): Promise<void>;
  /** Adds one. With `ttlMs`, the first increment opens a window that ends the counter. */
  abstract increment(key: string, ttlMs?: number): Promise<Counter>;
  /** True when the store answers. */
  abstract ping(): Promise<boolean>;
}
