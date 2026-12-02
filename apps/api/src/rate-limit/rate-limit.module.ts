import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Throttle, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';
import { SharedStore } from '../shared-state/shared-store.js';
import { SharedThrottlerStorage } from './shared-throttler.storage.js';

const WINDOW_MS = 60_000;

/**
 * Calls one visitor may make to one route per minute when the route sets no limit of its own:
 * twice the Drop Lab's one-second poll, far above what browsing, the quiz or the reco need.
 */
const PER_SESSION = 120;

/** Holds, orders, drop tokens, Nova and Studio: a checkout needs a handful of each. */
const STRICT_PER_SESSION = 10;

/**
 * Real fans that can share one public IPv4 during a drop: festival Wi-Fi or a mobile carrier's
 * NAT puts thousands behind one address. A per-IP limit tighter than they need together would
 * turn them away while a bot simply rotates addresses, so the IP limit is a flood ceiling only.
 */
const FANS_PER_ADDRESS = 2_000;

/** The stricter session limit of the routes that move tickets or call paid services. */
export const StrictRateLimit = () =>
  Throttle({ session: { limit: STRICT_PER_SESSION, ttl: WINDOW_MS } });

/**
 * Two counters per route, on every route but the health check: the session one spreads the
 * capacity fairly between visitors (a script that drops its cookie gets a new session, so it is
 * no bot defence), the IP one stops a single machine from flooding. The IP is the socket address
 * unless TRUST_PROXY names the proxy in front, so a spoofed X-Forwarded-For buys nothing.
 * The counts live on the shared store, so all api instances count each visitor together.
 */
@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [SharedStore],
      useFactory: (store: SharedStore) => ({
        storage: new SharedThrottlerStorage(store),
        throttlers: [
          {
            name: 'session',
            ttl: WINDOW_MS,
            limit: PER_SESSION,
            getTracker: (req: Partial<Request>) => req.sessionId ?? req.ip ?? 'unknown',
          },
          { name: 'ip', ttl: WINDOW_MS, limit: STRICT_PER_SESSION * FANS_PER_ADDRESS },
        ],
      }),
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class RateLimitModule {}
