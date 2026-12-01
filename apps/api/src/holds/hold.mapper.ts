import type { Hold } from '@eps/contracts';

export interface HoldRecord {
  id: string;
  tierId: string;
  qty: number;
  expiresAt: Date;
  extended: boolean;
}

/** `expiresAt` comes from the database clock; the client counts down from it. */
export function toHold(record: HoldRecord): Hold {
  return {
    holdId: record.id,
    tierId: record.tierId,
    qty: record.qty,
    expiresAt: record.expiresAt.toISOString(),
    extended: record.extended,
  };
}
