// The visitors of `make load-test`, run inside the Compose network (the loadgen service). All of
// them start at once, each with its own session cookie and its own keep-alive connection: they
// list the catalog and open the drop's event, then wait on the page until every visitor is
// there. The drop then opens for all of them at the same moment: a drop token, then one ticket.
// Progress goes to stderr; the last stdout line is the RunSummary as JSON.
import { randomUUID } from 'node:crypto';
import http from 'node:http';
import { performance } from 'node:perf_hooks';
import { type Answer, gauges, send } from './http-client.ts';
import { KINDS, type RunSummary, type Sample, summarize } from './summary.ts';

const target = new URL(process.env.TARGET_URL ?? 'http://proxy');
const visitors = Number(process.env.VISITORS ?? 10_000);
const tierId = process.env.TIER_ID ?? '';
const eventId = process.env.EVENT_ID ?? '';
if (tierId === '' || eventId === '') throw new Error('TIER_ID and EVENT_ID are required');

const samples: Sample[] = [];
const record = (answer: Answer) => {
  samples.push(answer.sample);
  return answer;
};

let browsed = 0;
let openDrop!: () => void;
const dropOpened = new Promise<void>((resolve) => {
  openDrop = resolve;
});
let connectionsAtDrop = 0;

/** Every visitor arrives here, browsing done or failed; the last one to arrive opens the drop. */
function arrive(): void {
  browsed += 1;
  if (browsed < visitors) return;
  connectionsAtDrop = gauges.connections;
  console.error(`loadgen: drop opens with ${connectionsAtDrop} connections open`);
  openDrop();
}

async function visit(): Promise<void> {
  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
  const cookie = `eps_sid=${randomUUID()}`;
  // As a browser would ask for the catalog; the drop's small JSON answers stay uncompressed.
  const browse = { cookie, 'accept-encoding': 'gzip, deflate, br, zstd' };
  const json = { cookie, 'content-type': 'application/json' };
  try {
    record(await send(agent, target, 'catalog', '/api/events', browse));
    record(await send(agent, target, 'event', `/api/events/${eventId}`, browse));
    arrive();
    await dropOpened;
    const token = record(
      await send(agent, target, 'token', `/api/drops/${tierId}/token`, json, ''),
    );
    if (token.sample.status !== 200) return;
    const { token: dropToken } = JSON.parse(token.body) as { token: string };
    const hold = JSON.stringify({ tierId, qty: 1, dropToken });
    record(await send(agent, target, 'hold', '/api/holds', json, hold));
  } finally {
    agent.destroy();
  }
}

const started = performance.now();
const loadBefore = performance.eventLoopUtilization();
console.error(`loadgen: ${visitors} visitors start at once against ${target.origin}`);
const progress = setInterval(() => {
  const { connections, inFlight } = gauges;
  console.error(`loadgen: ${connections} connections open, ${inFlight} requests in flight`);
}, 2_000);
await Promise.all(Array.from({ length: visitors }, visit));
clearInterval(progress);

const summary: RunSummary = {
  visitors,
  peakConnections: gauges.peakConnections,
  peakInFlight: gauges.peakInFlight,
  connectionsAtDrop,
  totalS: Number(((performance.now() - started) / 1000).toFixed(2)),
  generatorLoad: Number(performance.eventLoopUtilization(loadBefore).utilization.toFixed(2)),
  kinds: KINDS.map((kind) => summarize(kind, samples)),
};
console.log(JSON.stringify(summary));
