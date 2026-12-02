-- A database from before this index may hold duplicates (a reload at checkout used to leave the
-- first hold active). Keep each session's newest active hold per tier, release the rest and
-- return their tickets exactly once, so the index can be built.
WITH ranked AS (
  SELECT id, row_number() OVER (PARTITION BY session_id, tier_id ORDER BY created_at DESC, id) AS rn
    FROM holds WHERE status = 'active'
), released AS (
  UPDATE holds h SET status = 'released'
    FROM ranked r
   WHERE h.id = r.id AND r.rn > 1 AND h.status = 'active'
  RETURNING h.tier_id, h.qty
), returned AS (
  SELECT tier_id, sum(qty)::int AS qty FROM released GROUP BY tier_id
)
UPDATE ticket_tiers t
   SET available = t.available + returned.qty
  FROM returned
 WHERE t.id = returned.tier_id;--> statement-breakpoint
CREATE UNIQUE INDEX "holds_session_tier_active_idx" ON "holds" USING btree ("session_id","tier_id") WHERE "holds"."status" = 'active';
