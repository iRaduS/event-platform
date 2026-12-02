import { Module } from '@nestjs/common';
import { PassportEventsModule } from '../passport-events/passport-events.module.js';
import { OrdersController } from './orders.controller.js';
import { OrdersRepository } from './orders.repository.js';
import { OrdersService } from './orders.service.js';
import { PaymentSimulator } from './payment-simulator.js';

@Module({
  imports: [PassportEventsModule],
  controllers: [OrdersController],
  providers: [OrdersRepository, OrdersService, PaymentSimulator],
})
export class OrdersModule {}
