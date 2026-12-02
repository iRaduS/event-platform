import http from 'node:http';
import { performance } from 'node:perf_hooks';
import type { Kind, Sample } from './summary.ts';

/** Generous on purpose: a slow answer is measured as slow, not turned into an error. */
const REQUEST_TIMEOUT_MS = 120_000;

/** Open sockets and requests in flight across all visitors, with their peaks. */
export const gauges = { connections: 0, peakConnections: 0, inFlight: 0, peakInFlight: 0 };

const counted = new WeakSet<object>();

function track(socket: import('node:net').Socket): void {
  if (counted.has(socket)) return;
  counted.add(socket);
  gauges.connections += 1;
  gauges.peakConnections = Math.max(gauges.peakConnections, gauges.connections);
  socket.once('close', () => {
    gauges.connections -= 1;
  });
}

export interface Answer {
  sample: Sample;
  body: string;
}

/**
 * One request on the visitor's own keep-alive connection (an agent with a single socket), so
 * each visitor holds one connection for its whole visit, as a browser tab would.
 */
export function send(
  agent: http.Agent,
  target: URL,
  kind: Kind,
  path: string,
  headers: Record<string, string>,
  body?: string,
): Promise<Answer> {
  const startedMs = performance.now();
  gauges.inFlight += 1;
  gauges.peakInFlight = Math.max(gauges.peakInFlight, gauges.inFlight);
  return new Promise<Answer>((resolve) => {
    let settled = false;
    const done = (status: number, instance: string, text: string, error?: string) => {
      if (settled) return;
      settled = true;
      gauges.inFlight -= 1;
      const sample: Sample = { kind, status, startedMs, endedMs: performance.now(), instance };
      if (error !== undefined) sample.error = error;
      resolve({ sample, body: text });
    };
    const request = http.request(
      {
        agent,
        host: target.hostname,
        port: target.port || 80,
        path,
        method: body === undefined ? 'GET' : 'POST',
        headers,
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => {
          const servedBy = response.headers['x-served-by'];
          const instance = typeof servedBy === 'string' ? servedBy : '-';
          done(response.statusCode ?? 0, instance, Buffer.concat(chunks).toString('utf8'));
        });
        response.on('error', (error) => {
          done(0, '-', '', error.message);
        });
      },
    );
    request.on('socket', track);
    request.setTimeout(REQUEST_TIMEOUT_MS, () => request.destroy(new Error('timeout')));
    request.on('error', (error: NodeJS.ErrnoException) => {
      done(0, '-', '', error.code ?? error.message);
    });
    request.end(body);
  });
}
