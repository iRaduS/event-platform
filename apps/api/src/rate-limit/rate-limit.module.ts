import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';

const WINDOW_MS = 60_000;

/** Calls one visitor may make to one guarded route per minute: a checkout needs a handful. */
const PER_SESSION = 10;

/**
 * Real fans that can share one public IPv4 during a drop: festival Wi-Fi or a mobile carrier's
 * NAT puts thousands behind one address. A per-IP limit tighter than they need together would
 * turn them away while a bot simply rotates addresses, so the IP limit is a flood ceiling only.
 */
const FANS_PER_ADDRESS = 2_000;

/**
 * Two counters per guarded route (holds, orders, drop tokens): the session one is the fairness
 * limit, the IP one stops a single machine from flooding. The IP is the socket address unless
 * TRUST_PROXY names the proxy in front, so a spoofed X-Forwarded-For buys nothing.
 */
@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: 'session',
          ttl: WINDOW_MS,
          limit: PER_SESSION,
          getTracker: (req: Partial<Request>) => req.sessionId ?? req.ip ?? 'unknown',
        },
        { name: 'ip', ttl: WINDOW_MS, limit: PER_SESSION * FANS_PER_ADDRESS },
      ],
    }),
  ],
})
export class RateLimitModule {}
