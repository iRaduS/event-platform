import { Module } from '@nestjs/common';
import { BudgetModule } from '../budget/budget.module.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { LlmModule } from '../llm/llm.module.js';
import { MlModule } from '../ml/ml.module.js';
import { OrganizerController } from './organizer.controller.js';
import { OrganizerRepository } from './organizer.repository.js';
import { OrganizerService } from './organizer.service.js';

/** POST /organizer/events: Organizer Studio's generator, live through the LLM port or templated. */
@Module({
  imports: [LlmModule, CatalogModule, MlModule, BudgetModule],
  controllers: [OrganizerController],
  providers: [OrganizerRepository, OrganizerService],
})
export class OrganizerModule {}
