import type { HealthResponse } from '@eps/contracts';
import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service.js';

/** Reports dependencies in the body; answers 200 even when one is down. */
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  check(): Promise<HealthResponse> {
    return this.health.check();
  }
}
