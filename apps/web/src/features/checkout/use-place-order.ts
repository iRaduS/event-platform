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

/**
 * POST /orders. One attempt is one hold: every retry for it (automatic after a network error,
 * or "Încearcă din nou" after a declined payment) sends the same `Idempotency-Key`, so the API
 * charges at most once. A new hold, or a paid order, starts a new key.
 */
export function usePlaceOrder(onPaid: (order: OrderResponse) => void) {
  const attempt = useRef<{ holdId: string; key: string } | null>(null);
  const mutation = useMutation({
    mutationFn: ({ body, key }: { body: OrderCreateRequest; key: string }) =>
      createOrder(body, key),
    retry: (failures, error) => failures < MAX_AUTO_RETRIES && isTransient(error),
    onSuccess: (order) => {
      attempt.current = null;
      onPaid(order);
    },
  });

  const pay = (body: OrderCreateRequest) => {
    if (mutation.isPending) return;
    if (attempt.current?.holdId !== body.holdId) {
      attempt.current = { holdId: body.holdId, key: crypto.randomUUID() };
    }
    mutation.mutate({ body, key: attempt.current.key });
  };

  return { pay, isPending: mutation.isPending, error: mutation.error, reset: mutation.reset };
}
