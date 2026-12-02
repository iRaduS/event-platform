import type { HealthResponse } from '@eps/contracts';
import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { HealthService } from './health.service.js';

/**
 * Reports dependencies in the body; answers 200 even when one is down. Not rate-limited: the
 * Docker healthcheck calls it every few seconds.
 */
@Controller('health')
@SkipThrottle({ session: true, ip: true })
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  check(): Promise<HealthResponse> {
    return this.health.check();
  }
}
