import type { OrderCreateRequest, OrderResponse } from '@eps/contracts';
import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import { ApiRequestError } from '@/shared/api/client';
import { createOrder } from './hold-api';

/** A dropped connection or a 5xx may not have reached the API: worth a retry with the same key. */
function isTransient(error: unknown): boolean {
  return !(error instanceof ApiRequestError) || error.status >= 500;
}

const MAX_AUTO_RETRIES = 2;

/** The API refuses an order sooner than 3 s after its hold (a bot guard); a fast human waits. */
const MIN_CHECKOUT_MS = 3000;

interface Payment {
  body: OrderCreateRequest;
  key: string;
  notBefore: number;
}

async function send({ body, key, notBefore }: Payment): Promise<OrderResponse> {
  const wait = notBefore - Date.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  return createOrder(body, key);
}

/**
 * POST /orders. One attempt is one hold: every retry for it (automatic after a network error,
 * or "Încearcă din nou" after a declined payment) sends the same `Idempotency-Key`, so the API
 * charges at most once. A new hold, or a paid order, starts a new key.
 */
export function usePlaceOrder(onPaid: (order: OrderResponse) => void) {
  const attempt = useRef<{ holdId: string; key: string } | null>(null);
  // Refs, not render state: a second submit in the same frame must see the first one.
  const inFlight = useRef(false);
  const paidOrderId = useRef<string | null>(null);
  const mutation = useMutation({
    mutationFn: send,
    retry: (failures, error) => failures < MAX_AUTO_RETRIES && isTransient(error),
    onSettled: () => {
      inFlight.current = false;
    },
    onSuccess: (order) => {
      attempt.current = null;
      // An idempotent replay answers with the same order; it was already handled once.
      if (paidOrderId.current === order.orderId) return;
      paidOrderId.current = order.orderId;
      onPaid(order);
    },
  });

  /** `heldAt`: when the hold arrived, on this device's clock. */
  const pay = (body: OrderCreateRequest, heldAt: number) => {
    if (inFlight.current) return;
    inFlight.current = true;
    if (attempt.current?.holdId !== body.holdId) {
      attempt.current = { holdId: body.holdId, key: crypto.randomUUID() };
    }
    mutation.mutate({ body, key: attempt.current.key, notBefore: heldAt + MIN_CHECKOUT_MS });
  };

  return { pay, isPending: mutation.isPending, error: mutation.error, reset: mutation.reset };
}
