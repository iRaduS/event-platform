import { HOLD_MINUTES } from '@eps/contracts';

/**
 * The hold transaction from CLAUDE.md, statement by statement. The conditional UPDATE is the
 * whole guarantee: it takes the tier's row lock, re-checks `available >= qty` on the latest
 * committed row, and decrements in place. Under contention every buyer queues on that lock,
 * so no two can spend the same ticket, and the CHECK (available >= 0) backs it up.
 */
export const RESERVE_TICKETS = `
  UPDATE ticket_tiers SET available = available - $2
   WHERE id = $1 AND available >= $2
  RETURNING available`;

/** Names the advisory-lock space of LOCK_SESSION_TIER; any constant unused elsewhere. */
const SESSION_TIER_LOCK_SPACE = 7_201_028;

/**
 * Opens the reserve: one session's holds on one tier run one at a time, before any row lock is
 * taken, so the release below always sees the previous hold and two of them never wait on each
 * other's rows. Different sessions never share the lock (barring a hash collision, which only
 * makes them queue), so a drop's buyers still meet only at the tier's row lock.
 */
export const LOCK_SESSION_TIER = `
  SELECT pg_advisory_xact_lock(${SESSION_TIER_LOCK_SPACE}, hashtext($2::text || ':' || $1::text))`;

/**
 * Then one active hold per session and tier: a reload at checkout or a changed quantity replaces
 * the hold instead of hoarding a second one. Same exactly-once pattern as RELEASE_HOLD; with no
 * active hold on the tier it touches no tier row.
 */
export const RELEASE_SESSION_TIER_HOLDS = `
  WITH released AS (
    UPDATE holds SET status = 'released'
     WHERE tier_id = $1 AND session_id = $2 AND status = 'active'
    RETURNING tier_id, qty
  ), returned AS (
    SELECT tier_id, sum(qty)::int AS qty FROM released GROUP BY tier_id
  )
  UPDATE ticket_tiers t
     SET available = t.available + returned.qty
    FROM returned
   WHERE t.id = returned.tier_id
  RETURNING returned.qty`;

export const INSERT_HOLD = `
  INSERT INTO holds (tier_id, session_id, qty, status, expires_at)
  VALUES ($1, $3, $2, 'active', now() + interval '${HOLD_MINUTES} minutes')
  RETURNING id, tier_id, qty, expires_at, extended, now() AS server_now`;

/**
 * Releases one active hold of this session and returns its tickets in one statement. A hold
 * that a concurrent order, release or sweep already moved out of `active` matches nothing.
 */
export const RELEASE_HOLD = `
  WITH released AS (
    UPDATE holds SET status = 'released'
     WHERE id = $1 AND session_id = $2 AND status = 'active'
    RETURNING tier_id, qty
  )
  UPDATE ticket_tiers t
     SET available = t.available + released.qty
    FROM released
   WHERE t.id = released.tier_id
  RETURNING t.id`;

/**
 * The expiry sweep, one statement: every tier, or only tier $1 when it is not null. Each expired
 * hold leaves `active` exactly once: under READ COMMITTED a row changed by a concurrent statement
 * is re-checked against `status = 'active'`, so overlapping sweeps (or a release racing one) never
 * return the same tickets twice. Tickets are summed per tier first because UPDATE ... FROM applies
 * only one source row per target row.
 */
export const RELEASE_EXPIRED_HOLDS = `
  WITH expired AS (
    UPDATE holds SET status = 'expired'
     WHERE status = 'active' AND expires_at <= now() AND ($1::text IS NULL OR tier_id = $1)
    RETURNING tier_id, qty
  ), returned AS (
    SELECT tier_id, sum(qty)::int AS qty FROM expired GROUP BY tier_id
  )
  UPDATE ticket_tiers t
     SET available = t.available + returned.qty
    FROM returned
   WHERE t.id = returned.tier_id
  RETURNING returned.qty`;

/** Tiers the sweep has work on, for the tier-by-tier retry. */
export const TIERS_WITH_EXPIRED_HOLDS = `
  SELECT DISTINCT tier_id FROM holds WHERE status = 'active' AND expires_at <= now()`;
