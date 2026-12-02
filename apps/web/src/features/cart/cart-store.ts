import { HOLD_MAX_QTY } from '@eps/contracts';
import { useEffect } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useBrataraStore } from '@/features/bratara/store';

/** One tier at a time, like a hold: the API holds a single tier per checkout. */
export interface CartLine {
  eventId: string;
  tierId: string;
  qty: number;
}

interface CartState {
  line: CartLine | null;
  /** Replaces the line; a quantity of 0 empties the cart. */
  set: (line: CartLine) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      line: null,
      set: (line) => {
        const qty = Math.min(HOLD_MAX_QTY, Math.max(0, line.qty));
        set({ line: qty > 0 ? { ...line, qty } : null });
      },
      clear: () => {
        set({ line: null });
      },
    }),
    { name: 'eps-cart', storage: createJSONStorage(() => sessionStorage) },
  ),
);

/** Keeps the Brățara's cart count equal to the cart, whoever filled it (a person or Nova). */
export function useCartCountSync(): void {
  const qty = useCartStore((s) => s.line?.qty ?? 0);
  const setCartCount = useBrataraStore((s) => s.setCartCount);
  useEffect(() => {
    setCartCount(qty);
  }, [qty, setCartCount]);
}
