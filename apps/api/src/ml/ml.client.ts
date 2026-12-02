import { type RecoItem, recoItemSchema, type RecoRequest } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import type { Env } from '../config/env.schema.js';
import type { MlItem } from './ml-item.js';

/** ml's POST /recommend takes the contract's RecoRequest as is and answers with scored items. */
const mlRecommendResponseSchema = z.object({ items: z.array(recoItemSchema) });

const mlItemSavedSchema = z.object({ id: z.string(), created: z.boolean() });

/** ml answered, but not with a 2xx. */
export class MlHttpError extends Error {
  constructor(
    path: string,
    readonly status: number,
  ) {
    super(`ml ${path} answered ${String(status)}`);
  }

  /** A 4xx: ml is up and refuses this payload, so sending it again cannot help. */
  get rejected(): boolean {
    return this.status >= 400 && this.status < 500;
  }
}

/**
 * HTTP client for the internal `ml` service. It also notices when ml comes back after failing
 * (health checks run every few seconds), so items that live only in ml's memory can be re-sent.
 */
@Injectable()
export class MlClient {
  private readonly baseUrl: string;
  private reachable = true;
  private readonly recoveryListeners = new Set<() => void>();

  constructor(config: ConfigService<Env, true>) {
    this.baseUrl = config.get('ML_URL', { infer: true });
  }

  /** Called whenever ml answers again after a failed call. */
  onRecovery(listener: () => void): void {
    this.recoveryListeners.add(listener);
  }

  async isHealthy(timeoutMs: number): Promise<boolean> {
    try {
      const response = await fetch(new URL('/health', this.baseUrl), {
        signal: AbortSignal.timeout(timeoutMs),
      });
      this.observe(response.ok);
      return response.ok;
    } catch {
      this.observe(false);
      return false;
    }
  }

  /** Rejects on a timeout, a non-2xx answer (MlHttpError) or a body that breaks the contract. */
  async recommend(request: RecoRequest, timeoutMs: number): Promise<RecoItem[]> {
    const body = await this.post('/recommend', request, timeoutMs);
    return mlRecommendResponseSchema.parse(body).items;
  }

  /** Adds or updates one catalog item in ml's memory; true when ml did not know it. */
  async saveItem(item: MlItem, timeoutMs: number): Promise<boolean> {
    const body = await this.post('/items', item, timeoutMs);
    return mlItemSavedSchema.parse(body).created;
  }

  private async post(path: string, payload: unknown, timeoutMs: number): Promise<unknown> {
    try {
      const response = await fetch(new URL(path, this.baseUrl), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new MlHttpError(path, response.status);
      const body: unknown = await response.json();
      this.observe(true);
      return body;
    } catch (error) {
      // A refused payload is still ml answering; counting it as down would re-run the resync.
      this.observe(error instanceof MlHttpError && error.rejected);
      throw error;
    }
  }

  private observe(ok: boolean): void {
    const recovered = ok && !this.reachable;
    this.reachable = ok;
    if (recovered) for (const listener of this.recoveryListeners) listener();
  }
}
