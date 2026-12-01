import { Module } from '@nestjs/common';
import { HoldExpiryJob } from './hold-expiry.job.js';
import { HoldsController } from './holds.controller.js';
import { HoldsRepository } from './holds.repository.js';
import { HoldsService } from './holds.service.js';
import { InventoryRepository } from './inventory.repository.js';

@Module({
  controllers: [HoldsController],
  providers: [HoldsRepository, InventoryRepository, HoldsService, HoldExpiryJob],
})
export class HoldsModule {}
