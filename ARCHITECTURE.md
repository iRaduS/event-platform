# EPS Next architecture

How the prototype is built, what guarantees it gives, and what would change on the way to
production. Quoted SQL is copied from the code; numbers come from the code, the model's metrics or
measured runs. Start with the [README](README.md) to run it.

## Containers

```mermaid
flowchart LR
  browser["Browser<br/>React app"]
  subgraph compose["docker compose: one network"]
    api["api · NestJS<br/>REST, SSE, the Vite build<br/>port 3000, published"]
    ml["ml · FastAPI, scikit-learn<br/>port 8000, internal"]
    db[("db · PostgreSQL 16<br/>port 5432, internal")]
    redis[("redis · Redis 8<br/>port 6379, internal")]
  end
  llm["LLM provider<br/>Anthropic or OpenAI-compatible"]
  meteo["Open-Meteo"]
  eleven["ElevenLabs"]
  youtube["YouTube embed"]
  browser -->|"/api, SSE, static files"| api
  api -->|"SQL, pool of 20"| db
  api -->|"counters, flags, 2 s caches"| redis
  api -->|"/recommend, /items"| ml
  api -.->|"only with a key"| llm
  api -.->|"online, event within 16 days"| meteo
  api -.->|"only with a key"| eleven
  browser -.->|"on Play, online"| youtube
```

- **Only `api` is published.** It serves the built web app with an SPA fallback, REST under
  `/api` and Nova's SSE stream. `db`, `redis` and `ml` are reachable only on the Compose network.
  `API_BIND` picks the host interface of the published port.
- **Boot order.** Compose starts `api` once `db`, `redis` and `ml` are healthy. The api applies the
  Drizzle migrations under a Postgres advisory lock, seeds an empty database from `data/generated/`
  in one transaction, then listens. It reports healthy only when `GET /api/health` sees both `db`
  and `ml`; `redis` is reported (`ok`, `down`, or `off` without `REDIS_URL`) but a Redis outage
  degrades the api instead of making it unhealthy (see [shared state](#shared-state-redis)).
- **Redis** holds the state that would otherwise sit in one api process's memory, so several api
  instances can serve together ([scale topology](#scale-topology)). It keeps nothing on disk
  (`--save ''`, no append-only file): everything in it has a TTL or is rebuilt on demand.
- **The ml image trains at build time.** Its Dockerfile regenerates the dataset from the seed,
  validates it and runs `train.py`, so the container downloads and trains nothing at run time.
- **Contracts.** `packages/contracts` holds the zod schemas for every route, SSE event and theme;
  the api validates bodies, params, queries and headers with them at the edge, and the web parses
  responses with the same schemas.

The schema is in `apps/api/drizzle/0000_initial_schema.sql`. Beyond the model in `CLAUDE.md`, it
adds what the features needed: `events.brand`, `energy`, `artists`, `group_fit` and `daytime` for
ranking, `ticket_tiers.next_price_cents`, `demo` and `drop`, `holds.created_at` for the checkout
guard, and `orders.request_hash` for idempotency.

## The atomic hold

`POST /api/holds` runs this transaction (`apps/api/src/holds/inventory.sql.ts` and
`inventory.repository.ts`; `HOLD_MINUTES` is 10). The advisory lock and the first `SELECT` handle
the session's earlier hold on the same tier; the decrement and the insert are the hold from
`CLAUDE.md`:

```sql
BEGIN;

SELECT pg_advisory_xact_lock(${SESSION_TIER_LOCK_SPACE}, hashtext($2::text || ':' || $1::text));

-- The session's live hold on this tier, if any.
SELECT id, tier_id, qty, expires_at, extended, now() AS server_now
  FROM holds
 WHERE tier_id = $1 AND session_id = $2 AND status = 'active' AND expires_at > now();
-- Same quantity: COMMIT and answer that hold as it is, deadline included (a reload at checkout).

-- Otherwise release the session's active hold on the tier and return its tickets.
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
RETURNING returned.qty;

UPDATE ticket_tiers SET available = available - $2
 WHERE id = $1 AND available >= $2
RETURNING available;
-- no row: ROLLBACK and answer 409 sold_out; nothing is written and the earlier hold stays

-- $4 is the live hold being replaced, or null: a replacement keeps its deadline and extension.
INSERT INTO holds (tier_id, session_id, qty, status, expires_at, extended)
SELECT $1, $3, $2, 'active',
       coalesce(replaced.expires_at, now() + interval '${HOLD_MINUTES} minutes'),
       coalesce(replaced.extended, false)
  FROM (VALUES (1)) AS fresh
  LEFT JOIN holds replaced ON replaced.id = $4::uuid
RETURNING id, tier_id, qty, expires_at, extended, now() AS server_now;

COMMIT;
```

`available` can never go below zero:

- **One conditional statement takes the tickets.** There is no `SELECT` followed by an `UPDATE`,
  so there is no gap between reading the stock and spending it.
- **The row lock serializes buyers of one tier.** The `UPDATE` locks the tier's row until the
  transaction ends; every concurrent buyer of that tier waits on it.
- **The stock is re-checked under the lock.** At Postgres' default READ COMMITTED, a waiting
  `UPDATE` re-evaluates `available >= $2` against the newest committed row once the lock is free. If
  the previous buyer took the last tickets, the condition fails and no row comes back.
- **No row, no hold.** The `INSERT` runs only after the decrement returned a row, in the same
  transaction, so every active hold has tickets behind it and a refused buyer writes nothing.
- **`CHECK (available >= 0)` is the backstop**, with `CHECK (available <= capacity)` and
  `CHECK (qty between 1 and 6)`: a bug in any other statement would fail instead of overselling.
- **One active hold per session and tier, and a reload buys no time.** A reload at `/checkout`
  posts the same tier and quantity again and gets the session's live hold back unchanged, deadline
  included, without touching the stock. A changed quantity releases the session's active hold on
  that tier, with the same exactly-once pattern as the release and the sweep, then takes the new
  quantity; the new hold inherits the old one's deadline and extension. An overdue hold the sweep
  has not reached yet is released too, and the new hold gets a fresh ten minutes. The advisory
  lock, taken before any row lock, makes one session's holds on one tier run one at a time, so the
  release always sees the previous hold; other sessions never share it, so a drop's buyers still
  meet only at the tier's row lock. A partial unique index on `(session_id, tier_id) WHERE status =
  'active'` is the backstop. This caps hoarding by one session; it does not stop a script that
  makes new sessions.

Hold times are database times (`now()`). Each hold response also carries `serverNow`, the
database's `now()`, so the client counts down to `expiresAt` on the server's clock (its own clock
plus the offset it measured), not on a phone clock that may be minutes off. A hold is unusable
once `expires_at` has passed, even before the sweep runs; the one extension
(`POST /api/holds/:id/extend`, +5 minutes) is a conditional update that requires an active,
unexpired, never-extended hold of the same session. Someone else's hold answers 404, so a hold id
reveals nothing.

### Expiry sweep

Every 30 seconds each api instance runs one statement (`$1` is null: every tier):

```sql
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
RETURNING returned.qty;
```

Each hold leaves `active` exactly once. If two sweeps, or a sweep and a release, touch the same
hold, the second waits for the first's row lock and then re-checks `status = 'active'` on the new
row, which no longer matches; its tickets are returned only by the statement that changed it. The
tickets are summed per tier first because `UPDATE ... FROM` applies one source row per target row.
Releasing a hold (`DELETE /api/holds/:id`) is the same pattern for one hold. A partial index on
`expires_at WHERE status = 'active'` keeps the sweep's scan small.

If the statement fails, for instance because one tier's `CHECK (available <= capacity)` refuses
the tickets back, the job sweeps again tier by tier, with `$1` set to each tier that has expired
holds. Every other tier is released; the failing one is logged by id and its holds stay active
until it is fixed. The error is never hidden, for example by capping `available` with `LEAST()`.

### Orders and idempotency

`POST /api/orders` requires an `Idempotency-Key` header (8 to 128 letters, digits, `-` or `_`):

1. The request is hashed: hold id, holder names, payment plan and method (not the demo's
   `simulateFailure` switch).
2. If the key is already stored, the order is replayed byte for byte when the session and the hash
   match; otherwise the answer is 409 `already_used`.
3. The hold must belong to the session, be active and unexpired, be at least 3 seconds old by the
   database clock (else 429), and the request must name one holder per ticket.
4. **Authorize.** The simulated payment waits 1.5 seconds and reserves the money. A declined one
   (402) writes nothing, so the hold stays active and the key stays free for the retry.
5. **Claim.** One transaction converts the hold with a conditional update (`status = 'active'` and
   `expires_at > now()` in its `WHERE`), computes the total from the tier (`price_cents + fee_cents`,
   times `qty`), and inserts the order and the named tickets with 192-bit random QR tokens.
6. **Capture or void.** Only an order that was written is captured. If the hold expired or went
   to a concurrent order during the 1.5-second wait, the claim matches nothing (or hits a unique
   constraint) and the authorization is voided, so money is never taken for a ticket that was not
   issued.

The same sequence fits a real PSP, with the idempotency key passed to it; a capture that fails
after the order is written would then need a compensation step (cancel the order, return the
tickets).

Behind the conditional update, `orders.hold_id` and `orders.idempotency_key` are both `UNIQUE`. A
concurrent retry or a second order on the same hold finds the hold already converted, or hits one of
the constraints; either way the service replays the stored order when key, session and request
match, and answers `already_used` otherwise. The web client sends the same key for every retry of
one hold, so a dropped connection never pays twice.

### Drop guards

Before any ticket moves, `POST /api/holds` passes these checks. The drop token applies only to drop
tiers (`drop = true`; in the seed, `nebula-x-2027-ultra-vip`), the rest to every tier:

- **Rate limits.** `@nestjs/throttler` is a global guard with two counters per route, kept in
  Redis so every api instance counts the same visitor together (a fixed one-minute window opened
  by the first call). Per session: 10 calls per minute on holds, orders, drop tokens, Nova and Organizer Studio (speech
  20), and 120 on every other route. Per IP: a flood ceiling of 20,000 per minute, wide because
  festival Wi-Fi and carrier NAT put many fans behind one address. `/api/health` is exempt. The
  per-session counter shares capacity fairly between visitors, but it is no bot defence: a script
  that drops its cookie gets a new session on every request. The real defence is the waiting room,
  Turnstile and limits at the edge. The IP is the socket address unless `TRUST_PROXY` names the
  proxy in front.
- **Drop token.** `POST /api/drops/:tierId/token` (rate-limited) returns
  `<expiry>.<HMAC-SHA256(session:tier:expiry)>`, valid 120 seconds. It is stateless, so any instance
  can verify it (with `timingSafeEqual`), and bound to one session and one tier. The key is
  `DROP_TOKEN_SECRET`, or else one random key that the first instance stores in Redis
  (set-if-absent) and every instance reads. In production a
  waiting room would hand it out; here it is issued on request.
- **Honeypot.** `POST /api/holds` accepts a `website` field that people never fill; any value blocks
  the request. Validation lets it through on purpose, so the guard, not a 400, answers.
- **Turnstile, optional, fails closed.** Only when `TURNSTILE_SECRET` is set: a missing token, a
  failed check or Cloudflare not answering within 3 seconds blocks the hold.
- **One answer for all of them:** 403 `forbidden`, "This request was blocked", so a bot learns
  nothing about which check it failed.
- **Minimum checkout time.** An order sooner than 3 seconds after its hold is refused with 429. The
  web client waits out the remainder for a fast human.

- **Drop gate.** With Redis, a tier seen at zero (a hold that took its last ticket, or a refusal
  when none are left) is flagged `soldout:<tier>` for 2 seconds, and every successful hold leaves a
  marker `hold:<session>:<tier>` that lives as long as the hold plus 30 seconds. While the flag is
  up, a session without a marker gets 409 `sold_out` at once, with no Postgres statement; a session
  holding tickets on the tier always goes through, to reload, change quantity or check out. The
  flag can only refuse early, never sell: Postgres still decides every sale, and the short TTL
  offers released or expired tickets again within seconds. If Redis errs, the gate lets every
  request through to Postgres.

The tier's drop flag is cached for 30 seconds in each process; inventory is never cached. The Drop
Lab reads `GET /api/drops/stats`: capacity, available, held, sold and oversold per drop tier from
the database, and the count of `POST /holds` answers by status, kept in Redis, so it covers every
instance since Redis started.

### Drop test result

`make drop-test` sends 5,000 `POST /api/holds` from 5,000 sessions, 500 at a time, for 100 tickets,
each after taking its drop token, then reads Postgres. Four runs on 2 December 2026, on a MacBook
with 8 GB RAM and Docker Desktop. All four predate Redis and the hold kept on reload (the fourth is
the build at commit `df1d109`) and have not been repeated on the final commit:

| Run | 201 created | 409 sold out | 5xx | Hold p50 | Hold p95 | Database                          | Result                    |
| --- | ----------- | ------------ | --- | -------- | -------- | --------------------------------- | ------------------------- |
| 1   | 100         | 4,900        | 0   | 1,716 ms | 3,993 ms | 100 active holds, `available = 0` | `OK 100/5000, oversold 0` |
| 2   | 100         | 4,900        | 0   | 2,117 ms | 4,391 ms | 100 active holds, `available = 0` | `OK 100/5000, oversold 0` |
| 3   | 100         | 4,900        | 0   | 1,367 ms | 4,029 ms | 100 active holds, `available = 0` | `OK 100/5000, oversold 0` |
| 4   | 100         | 4,900        | 0   | 2,008 ms | 3,039 ms | 100 active holds, `available = 0` | `OK 100/5000, oversold 0` |

The latency is queueing, not work: one api instance has 20 pooled connections for 500 requests in
flight, and every buyer of the tier waits for the same row lock. The
[path to production](#path-to-production) starts from these two queues. The same drop through a
proxy and three instances, with up to 10,000 simultaneous visitors, is in the README's
[Scale](README.md#scale) section: every run stayed exact (100 holds, nothing oversold), and none
passed on the swapping laptop it ran on.

## Shared state (Redis)

Everything the api instances must agree on, and that is not a sale, lives in Redis
(`apps/api/src/shared-state/`). Features use a small `SharedStore` port (get, set with TTL,
set-if-absent, delete, increment with a window); without `REDIS_URL` it is the process's memory.

| Key                                                     | Value      | TTL             | Used for                                                        |
| ------------------------------------------------------- | ---------- | --------------- | --------------------------------------------------------------- |
| `throttle:<throttler key>`                              | counter    | 60 s window     | rate limits, per session and per IP                             |
| `budget:ip:<ip>`                                        | counter    | 60 s            | Nova's live turns per IP                                        |
| `budget:turns:<UTC date>`, `budget:voice:<UTC date>`    | counter    | 26 h            | daily LLM turns (Nova and Studio), voice clips                  |
| `budget:{turns,voice}:<UTC date>:ip:<ip>`               | counter    | 26 h            | each address's share of them, at most a third                   |
| `soldout:<tier>`                                        | `1`        | 2 s             | the drop gate's flag                                            |
| `hold:<session>:<tier>`                                 | hold id    | the hold + 30 s | the drop gate's marker; refreshed on extend, deleted on release |
| `catalog:events`, `catalog:event:<id>`                  | JSON       | 2 s             | catalog cache; one load per process on a miss; Studio drops it  |
| `weather:<first day>/<last day>`                        | JSON       | 30 min          | Open-Meteo forecast cache                                       |
| `drop-token:key`                                        | random key | none            | signs drop tokens when `DROP_TOKEN_SECRET` is unset             |
| `drops:responses:{created,soldOut,rateLimited,blocked}` | counter    | none            | the Drop Lab's answer counts                                    |

- **Failure rules: no Redis error fails a request.** Commands time out after 500 ms and fail at
  once while the connection is down (no offline queue). After a failed or timed-out command, the
  instance refuses Redis commands at once for a second, then lets one probe, so a Redis that hangs
  costs one timeout, not one per command. The outage and the recovery are logged once each.
  - The catalog and weather caches, the sold-out flag and the markers **fail open**: the request
    goes to Postgres or Open-Meteo as if nothing were cached.
  - Nova's budget **fails closed**: the scripted route, which costs nothing.
  - Rate limits fall back to each process's own memory, the drop-token key to the process's own
    key (a token then verifies only on the instance that issued it), and a lost Drop Lab count is
    ignored.
  - `GET /api/health` reports `redis: down`, but the Compose healthcheck reads only `db` and `ml`:
    the api is degraded, not unhealthy.
- **Shared across instances:** rate limits, Nova's budget, the sold-out flag and markers, the
  catalog and weather caches, the drop-token key and the Drop Lab counts. **Not shared:** the
  30-second tier drop-flag cache, the voice audio cache, and the fallbacks during an outage.
- **A Redis restart** resets counters, budgets and the generated drop-token key, by design; set
  `DROP_TOKEN_SECRET` to keep tokens valid across it.
- **One process** (no `REDIS_URL`: the tests, `pnpm dev`): the drop gate and the catalog cache are
  off, everything else runs in memory as before.
- **Postgres stays the only place a ticket is sold.** Nothing in Redis grants a hold or changes
  stock; the worst a stale key can do is refuse a buyer for two seconds or show a catalog stock two
  seconds old.

## Scale topology

`docker-compose.scale.yml` adds, on top of the base file, a Caddy proxy (the only published
service, configured in `deploy/Caddyfile`) and two more api instances; how to run it and the load
test's results are in the README's [Scale](README.md#scale) section, the public deployment in
[DEPLOY.md](DEPLOY.md).

```mermaid
flowchart LR
  visitors["Browsers"]
  subgraph compose["docker compose -f docker-compose.yml -f docker-compose.scale.yml"]
    proxy["proxy · Caddy<br/>80 and 443, published"]
    api1["api"]
    api2["api-2"]
    api3["api-3"]
    db[("db")]
    redis[("redis")]
    ml["ml"]
  end
  visitors --> proxy
  proxy --> api1 & api2 & api3
  api1 & api2 & api3 --> db & redis & ml
```

- **Balancing.** `least_conn`, so long SSE streams count as open connections. Active health checks
  on `GET /api/health` every 10 seconds take an instance out after three failures in a row. There
  are no passive checks: in the first load-test run they counted overload as failure, took every
  instance out and answered 503. A request that cannot reach an instance is tried on another for
  up to 5 seconds; by default Caddy retries only requests that could not connect, so a POST is
  never sent twice.
- **Bounded upstream pool.** At most 128 connections per instance, kept alive and reused. Excess
  requests wait in the proxy instead of in the api's pool of 20 database connections, where they
  would fail after 10 seconds, and the proxy never dials thousands of connections at once: in the
  first run each new dial asked Docker's embedded DNS for the instance's address, and the lookups
  timed out (502). Two faults remain (README, [Scale](README.md#scale)): the remaining dials still
  resolve through that DNS, and the active health checks wait in the same pool, so under overload
  they time out and take instances out (503). Resolving the upstreams once with a refresh
  (Caddy's `dynamic` upstreams) and keeping health checks off the request queue come next.
- **Boot.** Only `api` migrates and seeds an empty database: `api-2` and `api-3` wait until it is
  healthy, and the proxy waits for all three. The migration's advisory lock would serialize them
  anyway; the seed's "only if empty" check would not, so the order matters.
- **Client address.** Caddy replaces a client's `X-Forwarded-For` with the address that connected
  (no `trusted_proxies`), and the instances trust exactly one hop (`TRUST_PROXY=1`). A forged header
  therefore changes neither the per-IP rate limit nor Nova's per-IP budget.
- **Streams and compression.** `flush_interval -1`: Nova's events are not buffered. Compression
  (zstd, gzip) applies to HTML, CSS, JavaScript, JSON and SVG, never to `text/event-stream`.
- **Keep-alive.** Node closes an idle connection after 5 seconds by default; a proxy reusing one at
  that moment gets a reset and answers 502. The api keeps them 65 seconds (`main.ts`), Caddy at most
  60.
- **Postgres connections.** Three pools of 20 make 60 of the default `max_connections` of 100. More
  instances need a connection pooler first ([path to production](#path-to-production)).
- **Every instance runs the expiry sweep** every 30 seconds. That is safe, because each hold leaves
  `active` exactly once, only redundant.
- **HTTPS.** With `SITE_ADDRESS` set to a domain name, Caddy obtains and renews a certificate
  itself; its state lives in named volumes. Locally it serves plain HTTP on one port.

## Recommendations

```text
quiz ends ─► POST /api/profile (answers, likes, skips)
          └► POST /api/reco ─► api ─► ml POST /recommend   (1.5 s budget)
                                 └─► on timeout or error: the api's own tag ranking
```

- **Fallback.** If ml does not answer within 1.5 seconds, answers an error or breaks the contract,
  the api ranks the catalog itself with fixed weights on sound match, group fit, energy and budget
  (the observable part of the simulated taste) and marks the response `source: "fallback"`.
- **Text space.** Two TF-IDF vectorizers, words (1-2 grams) and `char_wb` (3-5 grams), fitted on
  the event texts and the posts, then truncated SVD to 64 dimensions (92% of the variance), L2
  normalized.
- **User vector.** The mean of the chosen sounds' vectors and the liked events' vectors, minus 0.3
  times the mean disliked event.
- **Features**, six per event: `cos_sim` (user vector against event vector), `tag_overlap`,
  `group_fit`, `budget_fit`, `energy_gap` and `popularity` (click rate in the training sessions).
  A skipped question stays empty and is imputed with the training mean, so it neither helps nor
  hurts.
- **Ranker.** Mean imputation, standard scaling, then `LogisticRegression`, trained on 48,000
  impressions from 4,000 simulated sessions (80/20 split by whole session, stratified by persona).
- **Weather penalty.** For families only, an event open in the hot hours has its score multiplied
  by 0.8 (UV) or 0.6 (heat) when the typical climate on its dates raises that alert.
- **Diversity.** MMR with a trade-off of 0.75 between relevance and cosine similarity to the events
  already picked. Skipped events and the event on screen are left out.
- **Reasons.** A feature's lift is its weight times its standardized value, the log-odds it adds
  over an average impression. Lifts of at least 0.1 become chips, strongest first, at most three,
  plus the weather alert when it lowered the score. Labels come in RO or EN.
- **New events.** `POST /items` embeds an Organizer Studio event with the trained text space; it is
  ranked at once, without retraining.

On held-out sessions the model scores AUC 0.7716 and NDCG@3 0.5081, against 0.6378 and 0.3414 for
popularity and 0.7714 and 0.5074 for hand-set equal weights; it hits the persona's most bought event
in the top 3 for 7 of 8 personas (hand-set: 8 of 8). The simulated taste is linear in these
signals, so the model ties a sensible hand-weighted baseline; what it adds here is weights learned
from data and a click probability, not accuracy. Details, per-persona results and limits:
[MODEL_CARD.md](services/ml/artifacts/MODEL_CARD.md).

## Nova

`POST /api/agent/stream` takes the question, the locale, the page context (route, open event, cart
size) and up to 20 earlier messages, and answers Server-Sent Events: `step {id, label, status}`,
`ui {tool, args}`, `text {delta}` and `done {mode}`.

- **Provider port.** `LlmProvider` has two adapters on the official SDKs. `anthropic`
  (`@anthropic-ai/sdk`) streams Messages with tools and prompt caching, at low effort, with the
  server-side fallback beta enabled (`fallbacks: 'default'`), so a policy decline is re-run on the
  model Anthropic recommends instead of surfacing as a refusal. `openai` (`openai`) streams Chat
  Completions with function tools, the API compatible endpoints implement most widely;
  `LLM_BASE_URL` points it at one, and `LLM_REASONING_EFFORT`, when set, is sent as
  `reasoning_effort` (some reasoning models take tools there only with `none`). `LLM_PROVIDER` picks the adapter and `LLM_MODEL` the model;
  without both a key and a model, Nova runs in demo mode. Organizer Studio uses the same port for
  structured output.
- **One tool loop for both.** Run a model turn, execute the tools it asked for in order, feed back
  the results, until it answers without tools. At most 5 tool calls per turn: calls past the budget
  get an error result telling the model to answer; a model that keeps calling ends the turn. The
  whole live turn runs under an 8-second timeout, combined with the client's disconnect.
- **Data tools run on the server:** `search_events`, `get_prices`, `get_weather`, `recommend`. Each
  emits `step` running, then done or error, and returns JSON facts to the model; every price in them
  is a total with fees, in RON at the demo rate.
- **UI tools run on the client:** `spotlight`, `scroll_to`, `open_event`, `add_to_cart`,
  `show_weather_plan`. The server validates each call against the contract and the catalog's event,
  tier and target ids, streams it as `ui`, and tells the model only that it was shown. The contract
  allows only the known spotlight targets and sections and captions of at most 140 characters, and
  the JSON schemas the model sees are generated from it (`z.toJSONSchema`), so the two cannot drift.
- **Price rises only while ahead.** `get_prices` and the scripted price facts share one rule with
  the web's price ladder: a `priceRisesAt` already past is no announced rise.
- **No payment tool.** `add_to_cart` is the furthest Nova goes; its result reminds the model that
  the person pays with their own click and that payment is simulated.
- **Fallback.** If the live turn times out, fails or gives an unusable answer, the scripted route
  finishes it on the same stream, skipping UI actions already shown so tickets are never added
  twice, and ends with `done {mode: "demo"}`, which the UI labels.
- **Budget.** Before a live turn, the shared spend budget is asked (30 turns a minute per IP, 300
  a day for the platform); past it, or with Redis unreachable, the turn goes straight to the
  scripted route ([security notes](#security-notes)).
- **Demo traces.** Four JSON scripts in `apps/api/src/agent/scripts/`: the three chip questions
  (`packages/contracts/src/agent-demo.ts`) and a recommendation trace. A chip matches its script
  exactly; any other question goes through a keyword intent classifier (word prefixes in RO and EN,
  most hits wins) and falls back to the recommendation trace. `{placeholders}` are filled at run
  time from the catalog, the weather plan, the ranker and the message ("3 prieteni" is 4 people;
  budgets in euro or lei), and `when` conditions choose lines (within or over budget, on the event
  page or not, a price rise ahead or not).
- **Prompt.** Facts only from the catalog and the tools, no invented artists, prices as totals with
  "curs demo", never pay, show while telling. The tone comes from `theme.voice` of the open event,
  else NIBIRU's.

## Themes

- **Resolution.** A screen's theme is `event.theme`, else `organizer.theme`, else `platform`,
  resolved by the api in every event and ticket response. The built-in themes (`nibiru`,
  `beach-please`, `platform`) are read from `data/seed_facts.json`; Studio themes are stored on
  their organizer.
- **Routes.** Discovery screens wear the venue's theme (NIBIRU), `/passport` and `/lab/drop` the
  platform theme, event, checkout and ticket pages their event's theme, and Studio its preview.
- **CSS variables through the CSSOM.** Each theme gets one `[data-theme="<id>"] {}` rule, inserted
  with `insertRule`, and its tokens are set with `style.setProperty`; `<html data-theme>` selects
  it and Tailwind reads the variables. No CSS is assembled from strings, so a Studio accent cannot
  inject CSS; theme ids are validated slugs and the accent must be `#rrggbb` at the API edge.
- **Studio themes from one accent.** `themeFromAccent` in `packages/contracts` builds the full
  token set for both the live preview and the saved organizer, so the event looks like its preview.
  Text on the accent is black or white, whichever contrasts more (WCAG); the base is dark for a
  light accent and the light platform base for a dark one, so the accent also reads as text; the
  guide is the orb.
- **Brand names** (`NIBIRU`, `Beach, Please!`, `EPS`) come from the seed's `themes.<id>.name`;
  nothing hard-codes them.

## The Brățara

- **One activity at a time**, chosen by priority, oldest first within a priority: the hold timer
  (and an expired hold), the waiting room, Nova, alerts (and "Nova offline"), rewards; idle when
  none. The waiting-room slot exists and shows in `/lab/bratara`, but no purchase step fills it yet.
- **Server state only.** The hold timer counts down to the `expiresAt` the api returned, on the
  server's clock (`serverNow`); rewards are
  the stamps that appear between two `GET /api/passport` responses; the alert is the weather
  plan's; Nova's activity is her SSE steps.
- **Restraint.** It opens on its own at most once every 20 seconds, never over a visible primary
  button, and at checkout it shows only the timer.
- **Brand.** The stripe takes the level colour from `theme.levels`; the clasp shows the brand name.

## Passport

The server writes one `passport_events` row per session and stamp, at most once (a unique index
and `ON CONFLICT DO NOTHING`); the client only reads `GET /api/passport`.

| Stamp         | Id            | Written when                                  |
| ------------- | ------------- | --------------------------------------------- |
| Aterizare     | `landing`     | the session's first `POST /reco`              |
| Universul tău | `universe`    | `POST /profile` with at least one answer      |
| Plan de zbor  | `flight_plan` | `GET /weather?eventId=` (the event page plan) |
| Echipaj       | `crew`        | a successful `POST /holds` with `qty >= 2`    |
| Îmbarcare     | `boarding`    | a successful `POST /orders`                   |

Level: 5 stamps → 4, at least 3 → 3, at least 2 → 2, otherwise 1. Stamps earned by a hold or an
order are written after it commits, and a failure there is logged, never shown to the buyer.

## Weather

`GET /api/weather?eventId=`:

- **Forecast** from Open-Meteo (daily forecast plus optional marine data) for the event days within
  its 16-day horizon, cached 30 minutes per date range, with a 2.5-second timeout.
- **Typical** otherwise, or when Open-Meteo fails: days from `weather_typical.json` (24 June to
  5 September), with `kind: "typical"`, which the UI shows as "tipic pentru perioadă". The 2027
  festivals are all typical today.
- **Plan from rules.** The five rules in `weather_rules.json` fire on a day when all their
  conditions hold (a missing value never fires). Each firing rule maps to an alert kind (`uv-high`
  → `uv`, `heat` → `heat`, `wind-strong` → `wind`, `night-cool` → `cold_night`, `sea-swim` →
  `sea`), adds its items to the packing list and may move the arrival time later than the start.
- The plan's language follows `?locale=`, else `Accept-Language`.

## Voice

`POST /api/agent/speech` proxies ElevenLabs text-to-speech and streams `audio/mpeg` back.

- The key, voice and model stay on the server; the browser never sees them.
- Without `ELEVENLABS_API_KEY` or `ELEVENLABS_VOICE_ID` it answers 204, and the client speaks with
  `speechSynthesis`. An ElevenLabs failure answers 503 without the upstream body.
- Text is at most 500 characters. Finished audio is cached in memory by a hash of voice, model and
  text, least recently used out first (64 entries, 16 MB), so a repeated sentence costs one call.
- Rate limit: 20 requests per minute per session.
- In the browser the voice is off on every visit; once turned on in the Nova tab, each finished
  answer is cut to 500 characters at a sentence boundary and sent here. A 204, an error or no audio
  within 6 seconds switches to `speechSynthesis` (ro-RO or en-US).

## Path to production

In this order, because each step removes the bottleneck the next one would hit. The drop test shows
where the time goes today: requests queue for one of 20 pooled connections per instance, then for
one tier's row lock. Several api instances behind a proxy, with their shared state in Redis, are
already in place ([scale topology](#scale-topology)); they add request capacity, not database
capacity.

1. **Caching.** The catalog is already cached for 2 seconds in Redis and late drop buyers are
   refused from Redis's sold-out flag. Next: serve the catalog, event pages and recommendations
   for common profiles from a CDN or read replicas, never inventory. Every read that leaves
   Postgres frees a connection for holds.
2. **Connection pooling.** PgBouncer in transaction mode lets many api instances share a bounded
   number of Postgres connections. The hold is short and transaction-scoped, which suits it (its
   advisory lock is transaction-scoped too); it can shrink to one statement after that lock (a CTE
   that releases the session's earlier hold and inserts the new one only if the decrement returned
   a row), so the row lock spans one round trip instead of three, and each hold holds a pooled
   connection for four round trips instead of six. Migrations take a session advisory lock, so
   they must connect directly.
3. **Waiting room.** Admit buyers at a rate the row lock can serve, and hand each the drop token the
   api already verifies. Latency then comes from the queue position the buyer can see, not from
   lock contention. The rate limits it would sit behind are already shared between instances.
4. **Partitioning.** Partition `holds`, `orders` and `passport_events` by time so the sweep and the
   indexes stay small across drops. For one very hot tier, split its stock over several bucket rows
   and spend from a random bucket, so buyers queue on several locks instead of one.
5. **Outbox.** Stamps, the ml item push and, in production, e-mails and ticket delivery run today
   in process after the commit; `MlItemsSync` is a hand-rolled retry for one of them. An outbox
   table written in the same transaction, drained by a worker, makes them all at-least-once and
   keeps them off the request path.
6. **Sharding by `organizer_id`**, only then. Tiers and orders already carry `organizer_id`, so
   organizers can move to separate databases. Sharding spreads many organizers; it does nothing for
   one festival's hot tier, which is why it comes last.

## Security notes

- **Secrets stay on the server.** LLM, ElevenLabs, Turnstile and drop-token secrets are api
  environment variables; the web bundle reads none, and the browser talks only to the api (and to
  YouTube once someone presses Play).
- **Session.** An anonymous random UUID in the `eps_sid` cookie: `httpOnly`, `SameSite=Lax`,
  30 days. It is `Secure` on HTTPS requests (behind a proxy, only with `TRUST_PROXY`) and always
  with `COOKIE_SECURE=true`. Holds, profile and passport hang off it; there are no accounts.
- **Headers on every response** (`apps/api/src/security/security-headers.ts`, helmet), first in
  the chain, so static files, body-parser errors and 404s carry them too:
  `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
  img-src 'self'; font-src 'self'; connect-src 'self'; media-src 'self' blob:; frame-src
  https://www.youtube-nocookie.com; object-src 'none'; base-uri 'self'; form-action 'self';
  frame-ancestors 'none'`, plus helmet's defaults (`X-Content-Type-Options: nosniff`, same-origin
  COOP and CORP, `Origin-Agent-Cluster`), `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin` (YouTube refuses embeds without a referrer) and
  `Permissions-Policy: camera=(), geolocation=(), payment=(), usb=(), microphone=(self)`; no
  `X-Powered-By`. `frame-src` is the official embed, `media-src blob:` is Nova's voice. Inline
  styles are allowed because the theme registry, sonner, vaul and Radix insert `<style>` at run
  time; scripts never run inline, and in the browser the contracts switch zod to `jitless`
  (`packages/contracts/src/eval-free.ts`), so nothing probes for `eval`. HSTS only with
  `COOKIE_SECURE=true`, and no `upgrade-insecure-requests`, so http://localhost and a phone on the
  LAN keep working.
- **Cross-site writes refused.** A POST, PUT, PATCH or DELETE under `/api` whose `Sec-Fetch-Site`
  is neither `same-origin` nor `none` answers 403 before a session is minted. Clients that send no
  such header (curl, scripts) pass. Bodies are parsed as JSON only, so an HTML form on another site
  cannot post one.
- **zod at the edge.** Bodies, params, queries and the `Idempotency-Key` header are validated with
  the shared contracts; every error leaves as `{code, message}`, and an unexpected one as a plain
  500 without details.
- **Uniform answers.** All bot checks answer the same 403; another session's hold answers 404;
  ElevenLabs errors are never forwarded.
- **Organizer Studio.** With `ORGANIZER_KEY` (at least 16 characters) set, `POST
  /api/organizer/events` needs it in the `X-Organizer-Key` header, compared as SHA-256 digests with
  `timingSafeEqual` after the rate-limit guard; otherwise 401 `unauthorized`. The web asks for it
  once and keeps it in `sessionStorage` for the tab. Unset, Studio is open, as a local run needs.
  Studio holds at most 50 events (409 `limit_reached`; seeded events do not count), checked again
  under a lock when inserting. Names and briefs cannot carry control characters or bidirectional
  overrides, names not `<` or `>` either, and Nova's prompt says catalog and tool text are data, never instructions.
- **Nova's spend budget** (`apps/api/src/budget/nova-budget.ts`), on top of the per-session rate
  limit: 30 live turns a minute per client IP (`NOVA_IP_TURNS_PER_MINUTE`), and per UTC day 300 LLM
  turns for Nova and Studio drafts together (`NOVA_DAILY_TURNS`) and 100 ElevenLabs clips
  (`NOVA_DAILY_VOICE_CLIPS`) for the whole platform; replaying a cached clip is free. Sessions are
  free to mint, so no single client address may spend more than a third of either daily budget;
  its own counter is checked first, so an address over its share spends nothing from the
  platform's. Past a budget
  Nova answers from her script with `done {mode: "demo"}`, speech answers 204 so the browser
  speaks, and Studio uses its template. It fails closed: if Redis errs, the free path is taken.
- **Containers.** `api` and `ml` run as non-root users, on a read-only root filesystem with a
  tmpfs `/tmp`, with every capability dropped and `no-new-privileges`. The api's code is owned by
  root and npm is not in its runtime image. The scale overlay's Caddy keeps only
  `NET_BIND_SERVICE`, for ports 80 and 443, on a read-only filesystem. Every base image (node,
  python, postgres, redis, caddy) is pinned by its multi-platform index digest, so a rebuild gets
  the same image on amd64 and arm64; re-pin with `docker buildx imagetools inspect <image:tag>`.
- **Model output is checked.** Nova's UI calls are validated against the contract and the catalog
  before they reach the browser. A Studio draft is bounded field by field, and the event it makes
  is checked against `eventSchema` (ASCII ids) and ml's tag rule before it is stored, so a bad row
  never reaches `GET /api/events`. ml refusing an item (4xx) is logged and skipped, not retried
  forever.
- **Known limits.** Per-session limits are no bot defence and there is no waiting room; a session
  can re-hold its own tickets the moment its hold expires; an order is `paid` once the hold is
  claimed, before the capture returns; Turnstile has no web widget yet; Organizer Studio has one
  shared key, not accounts; `GET /api/tickets/:id` is protected only by the ticket's random UUID;
  the CSP allows inline styles; Redis keeps nothing on disk, and while it is down each instance
  counts the rate limits on its own; the voice clip cache is per instance; automatic HTTPS was
  tested once, on a VM with an sslip.io name, not through a renewal. The README lists them all under
  [known limits](README.md#known-limits).
