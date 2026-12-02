// `make load-test`: VISITORS (10,000) visitors, each with its own session and connection, browse
// the catalog and then fight for one drop of TICKETS (100), all at the same time, through the
// proxy of the scale stack (docker-compose.scale.yml). The visitors run in the loadgen container;
// this script resets the tier, starts them, then reads Postgres. Every hold must be exactly
// accounted for: TICKETS created, the rest sold out, nothing oversold, no 5xx, no failed
// request, no rate limit. Runs on plain Node (types are stripped).
import { findDropTier, readTier, resetTier } from './drop-test/database.ts';
import {
  eventOfTier,
  runGenerator,
  settleStatistics,
  transactions,
  waitForRateLimitWindows,
} from './load-test/stack.ts';
import { formatKind, type Kind } from './load-test/summary.ts';

const VISITORS = Number(process.env.VISITORS ?? 10_000);
const TICKETS = Number(process.env.TICKETS ?? 100);
/** What every visitor should get from each call when nothing goes wrong. */
const EXPECTED_OK: Record<Exclude<Kind, 'hold'>, number> = { catalog: 200, event: 200, token: 200 };

await waitForRateLimitWindows();
const tierId = findDropTier();
const eventId = eventOfTier(tierId);
resetTier(tierId, TICKETS);
console.log(`load-test: ${tierId} reset to ${TICKETS} tickets`);

const before = transactions();
const run = runGenerator({ VISITORS: String(VISITORS), TIER_ID: tierId, EVENT_ID: eventId });
await settleStatistics();
const after = transactions();
const tier = readTier(tierId);

console.log(
  `load-test: ${run.visitors} visitors in ${run.totalS} s; peak ${run.peakConnections} open ` +
    `connections and ${run.peakInFlight} requests in flight at once; ` +
    `${run.connectionsAtDrop} connections open when the drop opened`,
);
for (const kind of run.kinds) console.log(`load-test: ${formatKind(kind)}`);

const byKind = (kind: Kind) => run.kinds.find((summary) => summary.kind === kind);
const count = (kind: Kind, status: number) => byKind(kind)?.statuses[String(status)] ?? 0;
const failures = run.kinds.reduce(
  (sum, { statuses }) =>
    sum +
    Object.entries(statuses)
      .filter(([status]) => status === '0' || Number(status) >= 500)
      .reduce((total, [, n]) => total + n, 0),
  0,
);
const rateLimited = run.kinds.reduce((sum, { kind }) => sum + count(kind, 429), 0);
const created = count('hold', 201);
const soldOut = count('hold', 409);
const refusedByPostgres = after.rollbacks - before.rollbacks;
const oversold = Math.max(0, tier.heldTickets + tier.soldTickets - tier.capacity);

console.log(
  `load-test: 409 answered without Postgres: at least ${Math.max(0, soldOut - refusedByPostgres)} ` +
    `of ${soldOut} (Postgres rolled back ${refusedByPostgres} transactions, committed ` +
    `${after.commits - before.commits}); generator event loop busy ${Math.round(run.generatorLoad * 100)}%`,
);
console.log(
  `load-test: database: active holds ${tier.activeHolds}, available ${tier.available}, ` +
    `oversold ${oversold}; 5xx or failed requests ${failures}, 429 ${rateLimited}`,
);

const everyoneServed = Object.entries(EXPECTED_OK).every(
  ([kind, status]) => count(kind as Kind, status) === VISITORS,
);
const passed =
  everyoneServed &&
  created === TICKETS &&
  soldOut === VISITORS - TICKETS &&
  tier.activeHolds === TICKETS &&
  tier.available === 0 &&
  oversold === 0 &&
  failures === 0 &&
  rateLimited === 0;
console.log(
  `${passed ? 'OK' : 'FAIL'} ${created}/${VISITORS} held, oversold ${oversold}, ` +
    `peak ${run.peakConnections} connections, 5xx or failed ${failures}`,
);
process.exitCode = passed ? 0 : 1;
