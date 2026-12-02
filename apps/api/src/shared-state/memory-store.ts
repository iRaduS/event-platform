import type { OnModuleDestroy } from '@nestjs/common';
import { type Counter, SharedStore } from './shared-store.js';

const SWEEP_INTERVAL_MS = 60_000;

interface Entry {
  value: string;
  expiresAt: number;
}

/** The store without Redis: one process, so nothing is shared. Expired keys are swept away. */
export class MemoryStore extends SharedStore implements OnModuleDestroy {
  readonly shared = false;
  private readonly entries = new Map<string, Entry>();
  private readonly sweeper = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of this.entries) if (entry.expiresAt <= now) this.entries.delete(key);
  }, SWEEP_INTERVAL_MS).unref();

  get(key: string): Promise<string | null> {
    return Promise.resolve(this.live(key)?.value ?? null);
  }

  set(key: string, value: string, ttlMs: number): Promise<void> {
    this.entries.set(key, { value, expiresAt: Date.now() + ttlMs });
    return Promise.resolve();
  }

  setIfAbsent(key: string, value: string): Promise<boolean> {
    if (this.live(key)) return Promise.resolve(false);
    this.entries.set(key, { value, expiresAt: Infinity });
    return Promise.resolve(true);
  }

  delete(key: string): Promise<void> {
    this.entries.delete(key);
    return Promise.resolve();
  }

  increment(key: string, ttlMs?: number): Promise<Counter> {
    const now = Date.now();
    const entry = this.live(key) ?? {
      value: '0',
      expiresAt: ttlMs === undefined ? Infinity : now + ttlMs,
    };
    entry.value = String(Number(entry.value) + 1);
    this.entries.set(key, entry);
    return Promise.resolve({ count: Number(entry.value), ttlMs: entry.expiresAt - now });
  }

  ping(): Promise<boolean> {
    return Promise.resolve(true);
  }

  onModuleDestroy(): void {
    clearInterval(this.sweeper);
  }

  private live(key: string): Entry | undefined {
    const entry = this.entries.get(key);
    if (entry && entry.expiresAt <= Date.now()) {
      this.entries.delete(key);
      return undefined;
    }
    return entry;
  }
}
