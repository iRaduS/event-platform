// The load test's view of the scale stack, through `docker compose` (the Makefile exports
// COMPOSE_PROJECT_NAME and COMPOSE_FILE, so every call reaches the same project).
import { execFileSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { psql } from '../drop-test/database.ts';
import type { RunSummary } from './summary.ts';

const RATE_LIMIT_WINDOW_MS = 60_000;

function redis(...args: string[]): string {
  return execFileSync('docker', ['compose', 'exec', '-T', 'redis', 'redis-cli', ...args], {
    encoding: 'utf8',
  }).trim();
}

/**
 * All visitors share the generator's address, and one run spends half of a route's per-address
 * ceiling (20,000 a minute). Waits until the previous run's one-minute windows have closed, so a
 * run never inherits another's counts. The limits themselves are untouched.
 */
export async function waitForRateLimitWindows(): Promise<void> {
  const openWindows = () => Number(redis('EVAL', "return #redis.call('KEYS', 'throttle:*')", '0'));
  const deadline = Date.now() + RATE_LIMIT_WINDOW_MS + 15_000;
  let open = openWindows();
  if (open > 0) console.log(`load-test: waiting for ${open} rate-limit windows to close`);
  while (open > 0 && Date.now() < deadline) {
    await sleep(5_000);
    open = openWindows();
  }
  if (open > 0) console.log(`load-test: ${open} windows still open (other traffic?), going on`);
}

export function eventOfTier(tierId: string): string {
  const [row] = psql(`select event_id from ticket_tiers where id = :'tier';`, { tier: tierId });
  if (row?.[0] === undefined) throw new Error(`Tier ${tierId} not found`);
  return row[0];
}

export interface Transactions {
  commits: number;
  rollbacks: number;
}

/** Every hold Postgres refuses ends in ROLLBACK; holds and reads commit. */
export function transactions(): Transactions {
  const [row] = psql(
    `select xact_commit, xact_rollback from pg_stat_database where datname = current_database();`,
  );
  const [commits = 0, rollbacks = 0] = (row ?? []).map(Number);
  return { commits, rollbacks };
}

/** Postgres publishes a backend's counts within 10 s of it going idle. */
export const settleStatistics = () => sleep(12_000);

export function runGenerator(env: Record<string, string>): RunSummary {
  const args = ['compose', 'run', '--rm', '--no-deps', '-T'];
  for (const [name, value] of Object.entries(env)) args.push('-e', `${name}=${value}`);
  const stdout = execFileSync('docker', [...args, 'loadgen'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    maxBuffer: 16 * 1024 * 1024,
  });
  const last = stdout.trim().split('\n').at(-1) ?? '';
  return JSON.parse(last) as RunSummary;
}
