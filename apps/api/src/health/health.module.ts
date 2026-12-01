import { Module } from '@nestjs/common';
import { MlModule } from '../ml/ml.module.js';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

@Module({
  imports: [MlModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
