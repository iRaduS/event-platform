import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

export interface HoldAttempt {
  /** HTTP status of POST /api/holds, or 0 when the request itself failed. */
  status: number;
  latencyMs: number;
}

/**
 * One visitor with a fresh session cookie: asks for the drop token, then for one ticket.
 * Only the hold request is timed.
 */
async function attemptHold(baseUrl: string, tierId: string): Promise<HoldAttempt> {
  const headers = { cookie: `eps_sid=${randomUUID()}`, 'content-type': 'application/json' };
  try {
    const tokenResponse = await fetch(`${baseUrl}/api/drops/${tierId}/token`, {
      method: 'POST',
      headers,
    });
    if (!tokenResponse.ok) return { status: tokenResponse.status, latencyMs: 0 };
    const { token } = (await tokenResponse.json()) as { token: string };
    const started = performance.now();
    const response = await fetch(`${baseUrl}/api/holds`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ tierId, qty: 1, dropToken: token }),
    });
    await response.arrayBuffer();
    return { status: response.status, latencyMs: performance.now() - started };
  } catch {
    return { status: 0, latencyMs: 0 };
  }
}

/** `total` visitors, `concurrency` of them in flight at any moment. */
export async function runDrop(
  baseUrl: string,
  tierId: string,
  total: number,
  concurrency: number,
): Promise<HoldAttempt[]> {
  const attempts: HoldAttempt[] = [];
  let next = 0;
  const worker = async () => {
    while (next < total) {
      next += 1;
      attempts.push(await attemptHold(baseUrl, tierId));
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  return attempts;
}

export function percentile(sortedValues: number[], p: number): number {
  const index = Math.min(sortedValues.length - 1, Math.ceil((p / 100) * sortedValues.length) - 1);
  return sortedValues[Math.max(0, index)] ?? 0;
}
