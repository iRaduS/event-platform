import { Injectable } from '@nestjs/common';
import { SharedStore } from '../shared-state/shared-store.js';
import type { HoldRecord } from './hold.mapper.js';
import { HoldsRepository } from './holds.repository.js';

/** Short enough that tickets coming back (a release, the sweep) are offered again quickly. */
const SOLD_OUT_TTL_MS = 2_000;
/** The marker outlives the hold a little, so a buyer at the deadline is never turned away. */
const MARKER_MARGIN_MS = 30_000;

const soldOutKey = (tierId: string) => `soldout:${tierId}`;
const markerKey = (sessionId: string, tierId: string) => `hold:${sessionId}:${tierId}`;

/**
 * Turns a drop's late buyers away before Postgres: a tier seen at 0 is flagged for two seconds,
 * and a session without a hold on it gets 409 at once. A session holding tickets on the tier
 * always goes through, to reload, change quantity or check out. The flag can only refuse early:
 * Postgres still decides every sale. Only with Redis (one process gains little), and it fails
 * open: when Redis errs, every request goes to Postgres as if nothing were flagged.
 */
@Injectable()
export class DropGate {
  constructor(
    private readonly store: SharedStore,
    private readonly holds: HoldsRepository,
  ) {}

  async turnsAway(sessionId: string, tierId: string): Promise<boolean> {
    if (!this.store.shared) return false;
    try {
      const [soldOut, marker] = await Promise.all([
        this.store.get(soldOutKey(tierId)),
        this.store.get(markerKey(sessionId, tierId)),
      ]);
      return soldOut !== null && marker === null;
    } catch {
      return false;
    }
  }

  /** After a hold is created, reused or extended; `left` is the tier's stock after it, if known. */
  async held(sessionId: string, hold: HoldRecord, left: number | null): Promise<void> {
    if (!this.store.shared) return;
    const ttlMs = hold.expiresAt.getTime() - hold.serverNow.getTime() + MARKER_MARGIN_MS;
    const writes = [this.store.set(markerKey(sessionId, hold.tierId), hold.id, ttlMs)];
    if (left === 0) writes.push(this.store.set(soldOutKey(hold.tierId), '1', SOLD_OUT_TTL_MS));
    await this.quietly(...writes);
  }

  /** After a refusal: one ticket refused means none left; for more, the tier is asked. */
  async refused(tierId: string, qty: number): Promise<void> {
    if (!this.store.shared) return;
    if (qty > 1 && (await this.holds.available(tierId)) !== 0) return;
    await this.quietly(this.store.set(soldOutKey(tierId), '1', SOLD_OUT_TTL_MS));
  }

  async released(sessionId: string, tierId: string): Promise<void> {
    if (!this.store.shared) return;
    await this.quietly(this.store.delete(markerKey(sessionId, tierId)));
  }

  /** The store logs the outage; while it lasts the gate's reads fail too and let all through. */
  private async quietly(...writes: Promise<void>[]): Promise<void> {
    await Promise.allSettled(writes);
  }
}
