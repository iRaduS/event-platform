import { Module } from '@nestjs/common';
import { NovaBudget } from './nova-budget.js';

/** Nova's spend budget, for every caller of a paid service: Nova, its voice, Studio. */
@Module({
  providers: [NovaBudget],
  exports: [NovaBudget],
})
export class BudgetModule {}
