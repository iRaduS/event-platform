import { Module } from '@nestjs/common';
import { MlClient } from './ml.client.js';

@Module({
  providers: [MlClient],
  exports: [MlClient],
})
export class MlModule {}
