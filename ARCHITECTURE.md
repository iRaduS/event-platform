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
  end
  llm["LLM provider<br/>Anthropic or OpenAI-compatible"]
  meteo["Open-Meteo"]
  eleven["ElevenLabs"]
  youtube["YouTube embed"]
  browser -->|"/api, SSE, static files"| api
  api -->|"SQL, pool of 20"| db
  api -->|"/recommend, /items"| ml
  api -.->|"only with a key"| llm
  api -.->|"online, event within 16 days"| meteo
  api -.->|"only with a key"| eleven
  browser -.->|"on Play, online"| youtube
```

- **Only `api` is published.** It serves the built web app with an SPA fallback, REST under
  `/api` and Nova's SSE stream. `db` and `ml` are reachable only on the Compose network.
- **Boot order.** Compose starts `api` once `db` and `ml` are healthy. The api applies the Drizzle
  migrations under a Postgres advisory lock, seeds an empty database from `data/generated/` in one
  transaction, then listens. It reports healthy only when `GET /api/health` sees both `db` and `ml`.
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
`inventory.repository.ts`; `HOLD_MINUTES` is 10). The first two statements replace the session's
earlier hold on the same tier; the last two are the hold from `CLAUDE.md`:

```sql
BEGIN;

SELECT pg_advisory_xact_lock(${SESSION_TIER_LOCK_SPACE}, hashtext($2::text || ':' || $1::text));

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

INSERT INTO holds (tier_id, session_id, qty, status, expires_at)
VALUES ($1, $3, $2, 'active', now() + interval '${HOLD_MINUTES} minutes')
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
- **One active hold per session and tier.** A reload at `/checkout` or a changed quantity posts a
  new hold; its transaction first releases the session's active hold on that tier, with the same
  exactly-once pattern as the release and the sweep, then takes the new quantity. The advisory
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
4. The simulated payment waits 1.5 seconds. A declined one (402) writes nothing, so the hold stays
   active and the key stays free for the retry.
5. One transaction converts the hold with a conditional update (`status = 'active'` and
   `expires_at > now()` in its `WHERE`), computes the total from the tier (`price_cents + fee_cents`,
   times `qty`), and inserts the order and the named tickets with 192-bit random QR tokens.

The simulated payment runs before the hold is claimed, which is fine for a payment that cannot
take money. With a real PSP the order flips: claim the hold first (a `paying` status, or a pending
order under the `hold_id` UNIQUE), pass the idempotency key to the PSP, then finalise.

Behind the conditional update, `orders.hold_id` and `orders.idempotency_key` are both `UNIQUE`. A
concurrent retry or a second order on the same hold finds the hold already converted, or hits one of
the constraints; either way the service replays the stored order when key, session and request
match, and answers `already_used` otherwise. The web client sends the same key for every retry of
one hold, so a dropped connection never pays twice.

### Drop guards

Before any ticket moves, `POST /api/holds` passes these checks. The drop token applies only to drop
tiers (`drop = true`; in the seed, `nebula-x-2027-ultra-vip`), the rest to every tier:

- **Rate limits.** `@nestjs/throttler` is a global guard with two counters per route. Per
  session: 10 calls per minute on holds, orders, drop tokens, Nova and Organizer Studio (speech
  20), and 120 on every other route. Per IP: a flood ceiling of 20,000 per minute, wide because
  festival Wi-Fi and carrier NAT put many fans behind one address. `/api/health` is exempt. The
  per-session counter shares capacity fairly between visitors, but it is no bot defence: a script
  that drops its cookie gets a new session on every request. The real defence is the waiting room,
  Turnstile and limits at the edge. The IP is the socket address unless `TRUST_PROXY` names the
  proxy in front.
- **Drop token.** `POST /api/drops/:tierId/token` (rate-limited) returns
  `<expiry>.<HMAC-SHA256(session:tier:expiry)>`, valid 120 seconds. It is stateless, so any instance
  can verify it (with `timingSafeEqual`), and bound to one session and one tier. In production a
  waiting room would hand it out; here it is issued on request.
- **Honeypot.** `POST /api/holds` accepts a `website` field that people never fill; any value blocks
  the request. Validation lets it through on purpose, so the guard, not a 400, answers.
- **Turnstile, optional, fails closed.** Only when `TURNSTILE_SECRET` is set: a missing token, a
  failed check or Cloudflare not answering within 3 seconds blocks the hold.
- **One answer for all of them:** 403 `forbidden`, "This request was blocked", so a bot learns
  nothing about which check it failed.
- **Minimum checkout time.** An order sooner than 3 seconds after its hold is refused with 429. The
  web client waits out the remainder for a fast human.

The tier's drop flag is cached for 30 seconds; inventory is never cached. The Drop Lab reads
`GET /api/drops/stats`: capacity, available, held, sold and oversold per drop tier from the
database, and the count of `POST /holds` answers by status since the instance started.

### Drop test result

`make drop-test` sends 5,000 `POST /api/holds` from 5,000 sessions, 500 at a time, for 100 tickets,
each after taking its drop token, then reads Postgres. Four runs on 2 December 2026, on a MacBook
with 8 GB RAM and Docker Desktop; the fourth is the latest, on `main`:

| Run | 201 created | 409 sold out | 5xx | Hold p50 | Hold p95 | Database                          | Result                    |
| --- | ----------- | ------------ | --- | -------- | -------- | --------------------------------- | ------------------------- |
| 1   | 100         | 4,900        | 0   | 1,716 ms | 3,993 ms | 100 active holds, `available = 0` | `OK 100/5000, oversold 0` |
| 2   | 100         | 4,900        | 0   | 2,117 ms | 4,391 ms | 100 active holds, `available = 0` | `OK 100/5000, oversold 0` |
| 3   | 100         | 4,900        | 0   | 1,367 ms | 4,029 ms | 100 active holds, `available = 0` | `OK 100/5000, oversold 0` |
| 4   | 100         | 4,900        | 0   | 2,008 ms | 3,039 ms | 100 active holds, `available = 0` | `OK 100/5000, oversold 0` |

The latency is queueing, not work: one api instance has 20 pooled connections for 500 requests in
flight, and every buyer of the tier waits for the same row lock. The
[path to production](#path-to-production) starts from these two queues.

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
  `LLM_BASE_URL` points it at one. `LLM_PROVIDER` picks the adapter and `LLM_MODEL` the model;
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
where the time goes today: requests queue for one of 20 pooled connections, then for one tier's row
lock.

1. **Caching.** Serve the catalog, event pages and recommendations for common profiles from a CDN or
   a short-lived cache, never inventory. Every read that leaves Postgres frees a connection for
   holds; the tier flag cache already does this for the drop path.
2. **Connection pooling.** PgBouncer in transaction mode lets many api instances share a bounded
   number of Postgres connections. The hold is short and transaction-scoped, which suits it (its
   advisory lock is transaction-scoped too); it can shrink to one statement after that lock (a CTE
   that releases the session's earlier hold and inserts the new one only if the decrement returned
   a row), so the row lock spans one round trip instead of three, and each hold holds a pooled
   connection for four round trips instead of six. Migrations take a session advisory lock, so
   they must connect directly.
3. **Waiting room.** Admit buyers at a rate the row lock can serve, and hand each the drop token the
   api already verifies. Latency then comes from the queue position the buyer can see, not from
   lock contention, and the rate limits move from process memory to a shared store.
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
- **Cross-site writes refused.** A POST, PUT, PATCH or DELETE under `/api` whose `Sec-Fetch-Site`
  is neither `same-origin` nor `none` answers 403 before a session is minted. Clients that send no
  such header (curl, scripts) pass. Bodies are parsed as JSON only, so an HTML form on another site
  cannot post one.
- **zod at the edge.** Bodies, params, queries and the `Idempotency-Key` header are validated with
  the shared contracts; every error leaves as `{code, message}`, and an unexpected one as a plain
  500 without details.
- **Uniform answers.** All bot checks answer the same 403; another session's hold answers 404;
  ElevenLabs errors are never forwarded.
- **Model output is checked.** Nova's UI calls are validated against the contract and the catalog
  before they reach the browser. A Studio draft is bounded field by field, and the event it makes
  is checked against `eventSchema` (ASCII ids) and ml's tag rule before it is stored, so a bad row
  never reaches `GET /api/events`. ml refusing an item (4xx) is logged and skipped, not retried
  forever.
- **Known limits.** Payment runs before the hold is claimed; Organizer Studio is open to anyone
  (rate-limited only); no global budget for LLM and ElevenLabs spend; per-session limits are no bot
  defence; rate limits and Drop Lab counters in memory per instance; `GET /api/tickets/:id`
  protected only by the ticket's random UUID; Turnstile has no web widget yet; no CSP or HSTS
  headers; the port is published on all interfaces; base images are pinned by tag, not digest. The
  README lists them all under [known limits](README.md#known-limits).
