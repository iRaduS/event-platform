// `make drop-test`: 5,000 visitors with distinct sessions race for 100 tickets of the drop tier,
// 500 at a time, against the running stack. Then the database must show exactly 100 active
// holds, nothing left, nothing oversold and no 5xx. Runs on plain Node (types are stripped).
import { findDropTier, readTier, resetTier } from './drop-test/database.ts';
import { percentile, runDrop } from './drop-test/load.ts';

const BASE_URL = `http://localhost:${process.env.API_PORT ?? '3000'}`;
const TICKETS = 100;
const VISITORS = 5_000;
const CONCURRENCY = 500;

const tierId = findDropTier();
resetTier(tierId, TICKETS);
console.log(`drop-test: ${tierId} reset to ${TICKETS} tickets`);
console.log(`drop-test: ${VISITORS} visitors, ${CONCURRENCY} at a time, against ${BASE_URL}`);

const started = Date.now();
const attempts = await runDrop(BASE_URL, tierId, VISITORS, CONCURRENCY);
const elapsedS = (Date.now() - started) / 1000;

const byStatus = new Map<number, number>();
for (const { status } of attempts) byStatus.set(status, (byStatus.get(status) ?? 0) + 1);
const count = (status: number) => byStatus.get(status) ?? 0;
const serverErrors = attempts.filter(({ status }) => status >= 500 || status === 0).length;
const latencies = attempts
  .filter(({ status }) => status === 201 || status === 409)
  .map(({ latencyMs }) => latencyMs)
  .sort((a, b) => a - b);

const tier = readTier(tierId);
const oversold = Math.max(0, tier.heldTickets + tier.soldTickets - tier.capacity);

console.log(`drop-test: ${attempts.length} requests in ${elapsedS.toFixed(1)} s`);
console.log(`drop-test: statuses ${JSON.stringify(Object.fromEntries(byStatus))}`);
console.log(`drop-test: 201 created ${count(201)}, 409 sold out ${count(409)}`);
console.log(
  `drop-test: hold latency p50 ${percentile(latencies, 50).toFixed(0)} ms, ` +
    `p95 ${percentile(latencies, 95).toFixed(0)} ms`,
);
console.log(
  `drop-test: database: active holds ${tier.activeHolds}, available ${tier.available}, ` +
    `5xx ${serverErrors}`,
);

const passed =
  count(201) === TICKETS &&
  count(409) === VISITORS - TICKETS &&
  tier.activeHolds === TICKETS &&
  tier.available === 0 &&
  oversold === 0 &&
  serverErrors === 0;
console.log(`${passed ? 'OK' : 'FAIL'} ${count(201)}/${VISITORS}, oversold ${oversold}`);
process.exitCode = passed ? 0 : 1;
