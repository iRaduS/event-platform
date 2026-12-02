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
 * The session's live hold on the tier, if any. Same quantity: the reserve hands it back as it
 * is, so a reload at checkout keeps its deadline instead of starting a new ten minutes.
 */
export const FIND_LIVE_SESSION_TIER_HOLD = `
  SELECT id, tier_id, qty, expires_at, extended, now() AS server_now
    FROM holds
   WHERE tier_id = $1 AND session_id = $2 AND status = 'active' AND expires_at > now()`;

/**
 * Otherwise one active hold per session and tier: a changed quantity replaces the hold instead
 * of hoarding a second one, and an overdue hold the sweep has not reached yet goes too. Same
 * exactly-once pattern as RELEASE_HOLD; with no active hold on the tier it touches no tier row.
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

/**
 * A replacement ($4, the live hold it replaces) inherits that hold's deadline and extension, so
 * changing the quantity buys no time; with $4 null the hold gets the full ten minutes.
 */
export const INSERT_HOLD = `
  INSERT INTO holds (tier_id, session_id, qty, status, expires_at, extended)
  SELECT $1, $3, $2, 'active',
         coalesce(replaced.expires_at, now() + interval '${HOLD_MINUTES} minutes'),
         coalesce(replaced.extended, false)
    FROM (VALUES (1)) AS fresh
    LEFT JOIN holds replaced ON replaced.id = $4::uuid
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
