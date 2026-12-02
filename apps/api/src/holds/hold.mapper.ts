import type { Hold } from '@eps/contracts';

export interface HoldRecord {
  id: string;
  tierId: string;
  qty: number;
  expiresAt: Date;
  extended: boolean;
  /** The database's `now()` in the statement that wrote the hold. */
  serverNow: Date;
}

/** Both times come from the database clock; the client counts down on them, not its own. */
export function toHold(record: HoldRecord): Hold {
  return {
    holdId: record.id,
    tierId: record.tierId,
    qty: record.qty,
    expiresAt: record.expiresAt.toISOString(),
    extended: record.extended,
    serverNow: record.serverNow.toISOString(),
  };
}
