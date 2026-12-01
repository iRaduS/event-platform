import { type RecoItem, recoItemSchema, type RecoRequest } from '@eps/contracts';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import type { Env } from '../config/env.schema.js';

/** ml's POST /recommend takes the contract's RecoRequest as is and answers with scored items. */
const mlRecommendResponseSchema = z.object({ items: z.array(recoItemSchema) });

/** HTTP client for the internal `ml` service. */
@Injectable()
export class MlClient {
  private readonly baseUrl: string;

  constructor(config: ConfigService<Env, true>) {
    this.baseUrl = config.get('ML_URL', { infer: true });
  }

  async isHealthy(timeoutMs: number): Promise<boolean> {
    try {
      const response = await fetch(new URL('/health', this.baseUrl), {
        signal: AbortSignal.timeout(timeoutMs),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /** Rejects on a timeout, a non-2xx answer or a body that breaks the contract. */
  async recommend(request: RecoRequest, timeoutMs: number): Promise<RecoItem[]> {
    const response = await fetch(new URL('/recommend', this.baseUrl), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) throw new Error(`ml /recommend answered ${response.status}`);
    return mlRecommendResponseSchema.parse(await response.json()).items;
  }
}
