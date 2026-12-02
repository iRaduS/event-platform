import { percentile } from '../drop-test/load.ts';

/** The four calls each visitor makes, in order: two to browse, two to fight for the drop. */
export const KINDS = ['catalog', 'event', 'token', 'hold'] as const;
export type Kind = (typeof KINDS)[number];

export interface Sample {
  kind: Kind;
  /** HTTP status, or 0 when the request itself failed (see `error`). */
  status: number;
  startedMs: number;
  endedMs: number;
  /** The api instance that answered (the proxy's X-Served-By), or '-' when none did. */
  instance: string;
  error?: string;
}

export interface KindSummary {
  kind: Kind;
  requests: number;
  statuses: Record<string, number>;
  errors: Record<string, number>;
  instances: Record<string, number>;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  /** From the first request of this kind starting to the last one ending. */
  wallS: number;
  perSecond: number;
}

/** What the generator prints as its last stdout line, for the host script to judge. */
export interface RunSummary {
  visitors: number;
  peakConnections: number;
  peakInFlight: number;
  /** Connections open at the moment the drop opened, all visitors waiting on it. */
  connectionsAtDrop: number;
  totalS: number;
  /** Share of the run the generator's own event loop was busy; near 1 means it was the limit. */
  generatorLoad: number;
  kinds: KindSummary[];
}

const tally = (values: string[]) => {
  const counts: Record<string, number> = {};
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1;
  return counts;
};

export function summarize(kind: Kind, samples: Sample[]): KindSummary {
  const mine = samples.filter((sample) => sample.kind === kind);
  const latencies = mine.map((s) => s.endedMs - s.startedMs).sort((a, b) => a - b);
  const first = Math.min(...mine.map((s) => s.startedMs));
  const last = Math.max(...mine.map((s) => s.endedMs));
  const wallS = mine.length === 0 ? 0 : (last - first) / 1000;
  return {
    kind,
    requests: mine.length,
    statuses: tally(mine.map((s) => String(s.status))),
    errors: tally(mine.flatMap((s) => (s.error === undefined ? [] : [s.error]))),
    instances: tally(mine.map((s) => s.instance)),
    p50Ms: Math.round(percentile(latencies, 50)),
    p95Ms: Math.round(percentile(latencies, 95)),
    p99Ms: Math.round(percentile(latencies, 99)),
    wallS: Number(wallS.toFixed(2)),
    perSecond: wallS === 0 ? 0 : Math.round(mine.length / wallS),
  };
}

export function formatKind(summary: KindSummary): string {
  const { kind, requests, statuses, errors, instances, p50Ms, p95Ms, p99Ms } = summary;
  const failed = Object.keys(errors).length === 0 ? '' : ` errors ${JSON.stringify(errors)}`;
  return (
    `${kind.padEnd(7)} ${requests} requests ${JSON.stringify(statuses)}${failed}, ` +
    `p50 ${p50Ms} ms, p95 ${p95Ms} ms, p99 ${p99Ms} ms, ` +
    `${summary.perSecond}/s over ${summary.wallS} s, by instance ${JSON.stringify(instances)}`
  );
}
