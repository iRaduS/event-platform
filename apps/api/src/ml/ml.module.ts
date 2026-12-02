import { Module } from '@nestjs/common';
import { MlItemsSync } from './ml-items.sync.js';
import { MlClient } from './ml.client.js';

@Module({
  providers: [MlClient, MlItemsSync],
  exports: [MlClient, MlItemsSync],
})
export class MlModule {}
