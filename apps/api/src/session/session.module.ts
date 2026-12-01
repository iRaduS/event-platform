import { type MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import { SessionMiddleware } from './session.middleware.js';

@Module({})
export class SessionModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Probes and smoke checks should not mint sessions.
    consumer.apply(SessionMiddleware).exclude('health').forRoutes('{*path}');
  }
}
