import type { OrderTicket } from '@eps/contracts';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** What the visitor bought in this session; the tickets themselves come from GET /tickets/:id. */
export interface Purchase {
  orderId: string;
  eventId: string;
  eventName: string;
  tierName: string;
  tickets: OrderTicket[];
}

interface PurchaseState {
  purchases: Purchase[];
  add: (purchase: Purchase) => void;
  /** A ticket the API no longer knows (e.g. a reset demo) leaves the list. */
  forgetTicket: (ticketId: string) => void;
}

export const usePurchaseStore = create<PurchaseState>()(
  persist(
    (set) => ({
      purchases: [],
      add: (purchase) => {
        set((s) => ({
          purchases: [purchase, ...s.purchases.filter((p) => p.orderId !== purchase.orderId)],
        }));
      },
      forgetTicket: (ticketId) => {
        set((s) => ({
          purchases: s.purchases.filter((p) => !p.tickets.some((t) => t.id === ticketId)),
        }));
      },
    }),
    { name: 'eps-purchases', storage: createJSONStorage(() => sessionStorage) },
  ),
);

export function useLatestPurchase(): Purchase | undefined {
  return usePurchaseStore((s) => s.purchases[0]);
}

export function purchaseOfTicket(purchases: Purchase[], ticketId: string): Purchase | undefined {
  return purchases.find((p) => p.tickets.some((t) => t.id === ticketId));
}
