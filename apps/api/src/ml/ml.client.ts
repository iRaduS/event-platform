import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';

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
}
