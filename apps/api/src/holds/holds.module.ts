import { Module } from '@nestjs/common';
import { DropsModule } from '../drops/drops.module.js';
import { PassportEventsModule } from '../passport-events/passport-events.module.js';
import { DropGate } from './drop-gate.js';
import { HoldAdmission } from './hold-admission.js';
import { HoldExpiryJob } from './hold-expiry.job.js';
import { HoldsController } from './holds.controller.js';
import { HoldsRepository } from './holds.repository.js';
import { HoldsService } from './holds.service.js';
import { InventoryRepository } from './inventory.repository.js';
import { TurnstileVerifier } from './turnstile.verifier.js';

@Module({
  imports: [DropsModule, PassportEventsModule],
  controllers: [HoldsController],
  providers: [
    HoldsRepository,
    InventoryRepository,
    TurnstileVerifier,
    HoldAdmission,
    DropGate,
    HoldsService,
    HoldExpiryJob,
  ],
})
export class HoldsModule {}
