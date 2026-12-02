import type { ErrorCode, Hold } from '@eps/contracts';
import { create } from 'zustand';
import type { CartLine } from '@/features/cart/cart-store';
import { errorCodeOf } from '@/shared/api/client';
import { createHold, extendHold, releaseHold } from './hold-api';

export type HoldStatus = 'idle' | 'holding' | 'active' | 'expired' | 'sold_out' | 'error';

export type ExtendOutcome = 'extended' | 'already_extended' | 'expired' | 'failed';

interface HoldState {
  status: HoldStatus;
  hold: Hold | null;
  /** When the hold arrived, on this device's clock (orders may not follow too quickly). */
  heldAt: number;
  /** Server clock minus this device's, from the last hold response: the countdown runs on it. */
  clockOffsetMs: number;
  /** The cart line the hold (or the attempt) is for. */
  line: CartLine | null;
  /** Why the last hold attempt failed, when status is `error`. */
  failure: ErrorCode | undefined;
  /** Holds the line unless this exact line is already held, being held or settled. */
  ensure: (line: CartLine, drop: boolean) => Promise<void>;
  /** "Rezervă din nou": a fresh hold for the same line. */
  retry: (line: CartLine, drop: boolean) => Promise<void>;
  extend: () => Promise<ExtendOutcome>;
  expire: () => void;
  /** Gives the seats back (DELETE) and forgets the hold. */
  release: () => void;
  /** After a paid order: the hold is used up, nothing to release. */
  finish: () => void;
}

function clockOffsetOf(hold: Hold): number {
  return hold.serverNow === undefined ? 0 : Date.parse(hold.serverNow) - Date.now();
}

function sameLine(a: CartLine | null, b: CartLine): boolean {
  return a?.tierId === b.tierId && a.qty === b.qty;
}

export const useHoldStore = create<HoldState>()((set, get) => ({
  status: 'idle',
  hold: null,
  heldAt: 0,
  clockOffsetMs: 0,
  line: null,
  failure: undefined,
  ensure: async (line, drop) => {
    const { status, hold, line: heldLine } = get();
    if (status !== 'idle' && sameLine(heldLine, line)) return;
    // A new quantity on the same tier is replaced by the server, which keeps the deadline;
    // releasing the hold first would hand out a fresh ten minutes.
    const replaced = status === 'active' ? hold : null;
    const sameTier = heldLine?.tierId === line.tierId;
    if (replaced && !sameTier) void releaseHold(replaced.holdId).catch(() => undefined);
    set({ status: 'holding', hold: null, line });
    try {
      const created = await createHold(line.tierId, line.qty, drop);
      if (!sameLine(get().line, line)) return;
      set({
        status: 'active',
        hold: created,
        heldAt: Date.now(),
        clockOffsetMs: clockOffsetOf(created),
      });
    } catch (error) {
      const failure = errorCodeOf(error);
      // A sold-out quantity leaves the old hold standing for a quantity the buyer no longer wants:
      // give its seats back. After any other failure (a 429, the network) the seats stay the
      // buyer's, and "Rezervă din nou" replaces that hold on the server, keeping its deadline.
      if (replaced && sameTier && failure === 'sold_out') {
        void releaseHold(replaced.holdId).catch(() => undefined);
      }
      if (!sameLine(get().line, line)) return;
      set({ status: failure === 'sold_out' ? 'sold_out' : 'error', failure });
    }
  },
  retry: async (line, drop) => {
    set({ status: 'idle', hold: null, line: null });
    await get().ensure(line, drop);
  },
  extend: async () => {
    const { hold } = get();
    if (!hold) return 'failed';
    try {
      const extended = await extendHold(hold.holdId);
      set({ hold: extended, clockOffsetMs: clockOffsetOf(extended) });
      return 'extended';
    } catch (error) {
      const code = errorCodeOf(error);
      if (code === 'already_extended') {
        set({ hold: { ...hold, extended: true } });
        return 'already_extended';
      }
      if (code === 'hold_expired') {
        get().expire();
        return 'expired';
      }
      return 'failed';
    }
  },
  expire: () => {
    if (get().status === 'active') set({ status: 'expired', hold: null });
  },
  release: () => {
    const { hold } = get();
    if (hold) void releaseHold(hold.holdId).catch(() => undefined);
    set({ status: 'idle', hold: null, line: null });
  },
  finish: () => {
    set({ status: 'idle', hold: null, line: null });
  },
}));
