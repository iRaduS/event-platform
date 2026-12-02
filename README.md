# EPS Next

White-label ticketing prototype for EPS, the engine behind Beach, Please! and NIBIRU.

# Live demo: [206-189-49-148.sslip.io](https://206-189-49-148.sslip.io)

- **Run:** `docker compose up --build` (or `make up`), then open http://localhost:3000. No `.env`,
  key or internet connection is needed: without them the app runs in [demo mode](#demo-mode).
- **Real:** only `data/seed_facts.json` (venue, 2027 dates, Galaxia's public price, sources).
  **Synthetic:** the rest of `data/generated/`, built by `services/ml/dataset/build.py`, labelled "demo".
- **Keys:** `cp .env.example .env`, set `LLM_PROVIDER`, `LLM_MODEL` and that provider's API key, and
  `ELEVENLABS_API_KEY` + `ELEVENLABS_VOICE_ID` for Nova's voice. Then run the same command again.
- **Scale:** `make scale-up` puts a proxy and three api instances in front of the same database
  and Redis; `make load-test` measures them ([Scale](#scale)). [DEPLOY.md](DEPLOY.md) runs the same
  topology on one VM with HTTPS for a public demo.

How it is built and why: [ARCHITECTURE.md](ARCHITECTURE.md). The recommender:
[MODEL_CARD.md](services/ml/artifacts/MODEL_CARD.md). The data:
[DATASET_CARD.md](data/generated/DATASET_CARD.md).

Needs Docker with Compose 2.24 or newer. On the host, `make drop-test` and `make load-test` also
need Node 24+, `make test-api` Node and pnpm 12, and `make data`, `train` and `test-ml` need
`python3`.

## Demo mode

With no key and no network, the whole path still runs, on local data:

- **Nova** plays scripted traces (`apps/api/src/agent/scripts/`) on the same SSE stream as the live
  agent. Prices, dates, weather and recommendations in them are filled in at run time from the
  catalog, the weather plan and the ranker. Each scripted answer is labelled "demo" in the UI.
- **Weather** for events more than 16 days away (all of 2027 today), or with no network, comes from
  `data/generated/weather_typical.json`, labelled "tipic pentru perioadă".
- **Voice**, once someone turns it on in the Nova tab (it never autoplays): `POST /api/agent/speech`
  answers 204 and the browser speaks with `speechSynthesis`.
- **Fonts** come from Fontsource npm packages bundled into the build; nothing loads from a CDN.
- **Video:** the portal shows an original local poster; the official YouTube embed loads only when
  someone presses Play while online.
- **Organizer Studio** generates the event from templates instead of the LLM.

With keys, a provider error or a Nova turn longer than 8 seconds also falls back to the script.

## A 4-minute walkthrough

The curious → customer path on http://localhost:3000. RO is the default; the header switches to EN.

1. **Portal** `/`: press "Descoperă în 3 tap-uri".
2. **Quiz** `/quiz`: "Dansez toată noaptea", "Cu prietenii", then Latino and Electronic (each
   question can be skipped). Swipe the six posts labelled "demo": → likes, ← skips.
3. **"Universul tău"** `/universe`: GALAXIA first, its "De ce?" chips, three more matches with total
   prices. "Nu e pentru mine" drops the top match and re-ranks the list.
4. **Nova**: open the Brățara (click it, or Ctrl/Cmd+K), Nova tab, chip "Vin cu 3 prieteni, avem
   150 de euro de persoană". Nova lists her steps, spotlights the GALAXIA card, opens the event,
   spotlights the tiers and puts 4 × Acces General in the cart. The other two chips ask for the
   price for 4 with fees and for the weather at Galaxia. All three are in
   `packages/contracts/src/agent-demo.ts`.
5. **Event** `/e/galaxia-2027`: tiers with fees included, the price ladder, the weather plan. Press
   "Continuă la plată".
6. **Checkout** `/checkout`, one screen: a 10-minute hold starts and the Brățara shows only its
   timer; a reload brings back the same hold with the same deadline. Type four holder names, pick a plan and a method, press "Plătește …". The payment is
   simulated and labelled so; a demo checkbox makes it decline.
7. **Live ticket** `/ticket/:id`: QR code, countdown and day plan in the event's theme.
8. **Pașaport** `/passport`: the five stamps the server recorded along the way, and the level.
9. **Theme switch**: open Beach, Please! 2027 (from `/universe`, or `/e/beach-please-2027`). The
   whole interface, Brățara included, turns from pink to green.
10. **Organizer Studio** `/studio`: write a brief, pick an accent and a name; the page and the
    Brățara retint live. "Generează evenimentul" creates the organizer, a demo event and 3 tiers.
11. **Drop Lab** `/lab/drop`: live counters from `GET /api/drops/stats`. Run `make drop-test` in a
    terminal and watch them move.

## Four containers

`docker compose up --build` starts four services on one network; only `api` is published.

| Service | Technology                                  | Role                                                                 |
| ------- | ------------------------------------------- | -------------------------------------------------------------------- |
| `db`    | PostgreSQL 16                               | Source of truth: catalog, inventory, holds, orders, profiles, stamps |
| `redis` | Redis 8                                     | State the api instances share: counters, budgets, short caches       |
| `ml`    | Python, FastAPI, scikit-learn               | Recommendations: vectors, ranker, reasons                            |
| `api`   | NestJS, serving the Vite build on port 3000 | REST, Nova's SSE, the web app                                        |

- **Why Redis.** Rate-limit counters, Nova's spend budget, the Drop Lab counters and the key that
  signs drop tokens used to live in one api process's memory, so a second instance would have
  counted on its own. In Redis every instance sees the same numbers. Redis also holds a 2-second
  catalog cache and a 2-second "sold out" flag per tier: once a tier is seen at zero, a buyer with
  no hold on it gets 409 straight from Redis, without a Postgres statement.
- **Postgres still sells every ticket.** Holds, orders and stock are read and written only by the
  Postgres statements described in [the atomic hold](ARCHITECTURE.md#the-atomic-hold). The flag can
  only refuse early; it never grants a ticket, and a session holding tickets always goes to
  Postgres.
- **When Redis is down,** no request fails: the caches and the sold-out flag let requests through
  to Postgres, each instance enforces the rate limits on its own, Nova answers from her scripts
  (which cost nothing), and `GET /api/health` reports `redis: down` while the instance stays
  healthy. Redis keeps nothing on disk, so a restart resets counters and budgets.
- **A reload keeps the hold.** `POST /api/holds` for the same tier and quantity returns the
  session's active hold with its deadline. Another quantity replaces it but keeps the deadline and
  the one extension, so neither a reload nor a changed quantity buys time.

Without `REDIS_URL` (the api tests, `pnpm dev`) the same features run in the process's memory, and
the catalog cache and the sold-out flag are off.

## Make targets and tests

`make help` lists them.

| Target            | What it does                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| `make up`         | `docker compose up --build`, detached, and waits until db, redis, ml and api are healthy         |
| `make smoke`      | Checks that `/api/health` reports db and ml `ok` and that `/` serves the web app                 |
| `make drop-test`  | 5,000 hold requests for 100 tickets against the running stack, then checks Postgres              |
| `make scale-up`   | The [scale topology](#scale): a proxy and three api instances, on http://localhost:8080          |
| `make load-test`  | 10,000 simultaneous visitors browse, then race for 100 drop tickets, through the proxy           |
| `make scale-down` | Stops the scale stack and deletes its volumes                                                    |
| `make seed`       | Re-runs the idempotent seed inside the api container (the api also seeds an empty db at boot)    |
| `make test`       | `make test-api` and `make test-ml`                                                               |
| `make test-api`   | api tests on a throwaway Postgres per file, Redis for the drop gate (Testcontainers, Docker)     |
| `make test-ml`    | ml tests in `services/ml/.venv`                                                                  |
| `make data`       | Regenerates and validates `data/generated/`; the output is byte-identical to the committed files |
| `make train`      | Retrains the recommender into `services/ml/artifacts/`, model card included                      |
| `make zip`        | Builds `eps-next.zip` from committed files only                                                  |

Tests cover only the critical paths. **api: 53 tests in 11 files**: holds (50 parallel holds on 10
tickets, one active hold per session and tier, a repeated hold returned unchanged, the deadline
kept when the quantity changes, expiry and the tier-by-tier sweep, extension, release, drop token,
honeypot), the drop gate on Redis (late buyers refused without Postgres, released tickets offered
again, everything still answering with Redis down), orders (idempotency, double orders, declined
payment, the payment voided when the hold is lost during it, checkout speed, live ticket),
passport stamps, Organizer Studio (ASCII ids, the key, the cap), weather, guards (default rate
limit, cross-site writes, JSON-only bodies, security headers), Nova's budget and Nova (every demo
trace parses, past price rises).
**ml: 10 tests**: held-out metrics, `/recommend` (ranking, reasons, exclusions, weather penalty,
latency) and `/items`.

## Drop test

`make drop-test`, against a running stack, resets the drop tier `nebula-x-2027-ultra-vip` to 100
tickets and sends 5,000 `POST /api/holds` from 5,000 distinct sessions, 500 at a time. Each visitor
first takes its drop token, as it would from the waiting room. The script then reads Postgres: it
passes only with exactly 100 created and 4,900 sold-out answers, 100 active holds, `available = 0`,
no 5xx and nothing oversold.

Runs on 2 December 2026, MacBook with 8 GB RAM, Docker Desktop, on a stack started from a clean
unzip of the build at commit `df1d109`, before Redis, the hold kept on reload and the scale overlay
were added. Run 1 came straight after the image build, with the host still busy; runs 2 to 4
followed on a quiet host. **They have not been repeated on the final commit**: the same laptop was
swapping by then ([Scale](#scale) has the runs made on the final hold path, through the proxy).

| Run | Time   | 201 created | 409 sold out | 5xx | Hold p50 | Hold p95 | Result                    |
| --- | ------ | ----------- | ------------ | --- | -------- | -------- | ------------------------- |
| 1   | 30.5 s | 100         | 4,900        | 0   | 2,049 ms | 7,733 ms | `OK 100/5000, oversold 0` |
| 2   | 15.3 s | 100         | 4,900        | 0   | 1,395 ms | 1,534 ms | `OK 100/5000, oversold 0` |
| 3   | 16.5 s | 100         | 4,900        | 0   | 1,429 ms | 1,805 ms | `OK 100/5000, oversold 0` |
| 4   | 21.5 s | 100         | 4,900        | 0   | 1,890 ms | 2,187 ms | `OK 100/5000, oversold 0` |

Run 4 in full:

```text
drop-test: nebula-x-2027-ultra-vip reset to 100 tickets
drop-test: 5000 visitors, 500 at a time, against http://localhost:3000
drop-test: 5000 requests in 21.5 s
drop-test: statuses {"201":100,"409":4900}
drop-test: 201 created 100, 409 sold out 4900
drop-test: hold latency p50 1890 ms, p95 2187 ms
drop-test: database: active holds 100, available 0, 5xx 0
OK 100/5000, oversold 0
```

Latency is mostly queueing: 500 requests in flight share 20 database connections, and every buyer
of the same tier waits for that tier's row lock. In the current code, once the tier reaches zero,
Redis's sold-out flag answers the remaining buyers without a Postgres statement; the runs above
were measured before that flag existed. Overselling is impossible by construction: the
only statement that takes tickets is `UPDATE ... SET available = available - $2 WHERE id = $1 AND
available >= $2`, which re-checks the stock on the newest row under the lock, and
`CHECK (available >= 0)` backs it up. [ARCHITECTURE.md](ARCHITECTURE.md#the-atomic-hold) has the
details.

## Scale

`docker-compose.scale.yml` is an overlay on the base file (`docker compose -f docker-compose.yml
-f docker-compose.scale.yml up --build`). `docker compose up --build` alone is unchanged: one api
on port 3000.

```text
visitors ──► proxy (Caddy, the only published service)
               ├─► api    ─┐
               ├─► api-2  ─┼─► db (Postgres), redis, ml
               └─► api-3  ─┘
```

- **Proxy.** Caddy, pinned by digest, configured in `deploy/Caddyfile`. It balances by least open
  connections (Nova's SSE streams count), checks `GET /api/health` on each instance every 10
  seconds (out of rotation after three failures in a row), keeps at most 128 reused connections
  per instance (more requests wait at the proxy, not in the api's database pool), and retries a
  request that cannot reach an instance on another for up to 5 seconds. Nova's stream is
  not buffered; HTML, CSS, JavaScript, JSON and SVG are compressed, `text/event-stream` never.
  Locally it serves plain HTTP; with `SITE_ADDRESS` set to a domain name it serves automatic HTTPS
  ([DEPLOY.md](DEPLOY.md)).
- **Three api instances** of the same build share db, redis and ml. The first migrates and seeds an
  empty database at boot; `api-2` and `api-3` start only once it is healthy, so they never race it.
  None is published.
- **The real client address.** The instances trust one proxy hop (`TRUST_PROXY=1`), and Caddy
  replaces any `X-Forwarded-For` a client sends with the address that connected to it, so a forged
  header changes nothing in the rate limits or Nova's per-IP budget.
- **Connections.** The api keeps idle connections 65 seconds and Caddy reuses them for at most 60,
  so the proxy never sends a request on a connection the api is closing. Each instance has a pool
  of 20 Postgres connections: 60 of Postgres' default 100.

```bash
make scale-up      # http://localhost:8080; SCALE_PORT=... picks another port
make load-test     # VISITORS=5000 TICKETS=100 change the sizes
make scale-down    # stops it and deletes its volumes
```

`make load-test` runs the visitors in a one-off `loadgen` container on the stack's network, aimed
at the proxy, so neither Docker Desktop's port forwarding nor the host's file-descriptor limit is
what gets measured. All visitors start at once, each with its own session cookie and its own
keep-alive connection. Each lists the catalog (`GET /api/events`) and opens the drop's event
(`GET /api/events/:id`), then waits on the page until every visitor has arrived. The drop then
opens for all of them at the same moment: each asks for its drop token
(`POST /api/drops/:tierId/token`) and for one ticket (`POST /api/holds`). The host script resets
the drop tier to 100 tickets first, waits until the previous run's one-minute rate-limit windows
have closed (all visitors share the generator's address, and one run uses half of a route's
per-address ceiling of 20,000 a minute; the limits stay on), and reads Postgres afterwards. It
prints, per call: requests, statuses, p50, p95 and p99 latency, throughput, and the instance that
answered (Caddy's `X-Served-By`, which it adds only for private client addresses); the peak of
open connections and of requests in flight; and a lower bound for the 409 answers that never
reached Postgres (409s minus the transactions Postgres rolled back, from `pg_stat_database`). It
passes with an `OK` line only when every visitor got the catalog, the event and a token, exactly
100 holds were created and the rest answered 409, the database shows 100 active holds, nothing
available and nothing oversold, and there was no 5xx, no failed request and no 429.

**Results: no run passed.** All runs were on 2 December 2026, on the 8 GB MacBook while it was busy
with other work. The host had about 16 MB of free memory, 5.3 GB of swap in use and a load
average between 100 and 270, and Docker's 3.8 GB VM was being swapped out by the host. These
numbers measure that laptop, not the design, and every run is listed. Run 1 used the first
proxy configuration; the later runs use the current one (see the fix below). "Failed" counts 5xx
answers plus requests the generator gave up on after 120 seconds.

| Run | Visitors | Peak open connections (at the drop) | Took  | Catalog / event / token answered 200 | Holds 201 / 409 / failed | Hold p50 / p95  | Database: active holds, available, oversold | Result                         |
| --- | -------- | ----------------------------------- | ----- | ------------------------------------ | ------------------------ | --------------- | ------------------------------------------- | ------------------------------ |
| 1   | 2,500    | 2,558 (1,001)                       | 574 s | 498 / 349 / 2,220                    | 100 / 1,022 / 1,098      | 14.8 s / 47.7 s | 100, 0, 0                                   | `FAIL`, 5,531 failed, 0 oversold |
| 2   | 1,000    | 1,000 (1,000)                       | 77 s  | 1,000 / 1,000 / 1,000                | 100 / 858 / 42           | 15.2 s / 19.4 s | 100, 0, 0                                   | `FAIL`, 42 failed, 0 oversold  |
| 3   | 10,000   | 10,000 (6,894)                      | 730 s | 664 / 4,824 / 3,176                  | 86 / 43 / 2,948 (+99 403) | 129 s / 138 s  | 100, 0, 0                                   | `FAIL`, 24,284 failed, 0 oversold |
| 4   | 500      | 500 (500)                           | 35 s  | 401 / 497 / 500                      | 100 / 400 / 0            | 9.3 s / 11.5 s  | 100, 0, 0                                   | `FAIL`, 102 failed, 0 oversold |
| 5   | 1,000    | 1,000 (1,000)                       | 175 s | 1,000 / 1,000 / 1,000                | 99 / 5 / 896             | 47.5 s / 107 s  | 100, 0, 0                                   | `FAIL`, 896 failed, 0 oversold |

What the runs show:

- **Nothing was oversold, in any run.** Every run ended with exactly 100 active holds and
  `available = 0`, even run 3, where most requests failed. In run 3, 14 holds were created after
  their buyer had stopped waiting for the answer; those buyers get the same hold back when they
  retry or reload (same tier and quantity), so no ticket is lost.
- **All three instances served.** Run 2's 1,000 holds were answered 333, 332 and 335 times by
  `api`, `api-2` and `api-3`. Drop tokens signed on one instance were accepted on another, and no
  request hit a rate limit.
- **Up to half of the 409s skipped Postgres** (run 2: at least 477 of 858). Because the visitors
  arrive together, most of them pass the sold-out check before the hundredth ticket is sold.
- **Run 1 found two proxy faults, now fixed.** Caddy opened a new connection to an instance for
  nearly every request. Each new dial asked Docker's embedded DNS for the address, and those
  lookups timed out (502). The passive health checks then counted the overload as failure, took
  every instance out of rotation and answered 503. The proxy now keeps at most 128 reused
  connections per instance (more requests wait at the proxy), with active health checks only.
- **Two proxy faults remain, found too late to fix and re-measure tonight.** New dials still
  look the instance up in Docker's DNS, which kept timing out on the starved machine (run 4's 102
  failures were 502s on browsing). And the active health checks wait in the same bounded pool as
  the requests, so under overload they time out and take instances out of rotation (run 5: 179
  answers of 503 `no upstreams available`). The next step is to resolve the upstreams once and
  refresh them (Caddy's `dynamic` upstreams) and to keep health checks out of the request queue.
- **What broke first: the machine, then Postgres connections.** In runs 2 and 5, browsing and
  tokens were all answered; the hold failures (42, then 714 of the 896) were holds that waited
  more than 10 seconds for one of their instance's 20 database connections (`timeout exceeded
  when trying to connect`), on a Postgres whose round trips had slowed with the host's swapping. In runs 1 and 3
  the api logs also show Redis commands passing the 500 ms timeout (131 times in run 1, each
  opening the one-second breaker, so the sold-out flag and the catalog cache fell back to
  Postgres) and new Postgres connections timing out. In run 3 the whole stack answered 20 to 70
  requests a second. Visitors queued at the proxy for minutes, and 99 drop tokens (valid
  120 seconds) expired before their hold reached an instance (403). On this laptop the generator
  was not the limit: its event loop was busy 58 to 72% of the time.

So the claim that this proves is narrow: under overload the sale stays correct, the three
instances share one set of counters and keys, and the proxy now degrades into a queue instead of
503s. It does not prove 10,000 simultaneous visitors served within seconds. That needs the same
test on hardware that is not swapping, which was not available tonight: one 4 GB VM running
only the stack, with the generator on another machine.

**What this covers, and what it does not.** It covers the hot path of a drop end to end: the proxy,
three instances, the rate limits counted in Redis on every call, drop tokens signed on one
instance and verified on another, the sold-out flag, and Postgres' row lock deciding every sale.
It does not cover recommendations (the single `ml` container is not on this path), Nova, checkout
and payment, or downloading the web app itself; it runs over plain HTTP from one address, while
real visitors bring TLS handshakes and many addresses; and the generator shares one 8 GB laptop
with the whole system (Docker's VM has about 3.8 GB), so the numbers are conservative and noisy,
not a capacity figure. There is one Postgres and one Redis. A production deployment would add, in
this order: a connection pooler (PgBouncer in transaction mode) so more instances do not mean more
Postgres connections; the catalog from a CDN or read replicas; a waiting room in front of each drop
that admits buyers at the rate the row lock serves and hands out the drop token the api already
checks; more ml workers; and a replicated Redis.

## Security

[ARCHITECTURE.md](ARCHITECTURE.md#security-notes) has the details.

- **Headers on every response,** API, static files and 404s alike: a Content Security Policy
  (scripts from the app's own origin only, no inline scripts or `eval`; frames only the official
  YouTube embed; `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `nosniff`,
  `strict-origin-when-cross-origin` referrers, same-origin COOP and CORP and a Permissions-Policy
  that allows only the microphone, for Nova. HSTS only with `COOKIE_SECURE=true`, so
  http://localhost and a phone on the LAN keep working.
- **Organizer Studio** can be locked with `ORGANIZER_KEY`: requests then need it in the
  `X-Organizer-Key` header (compared in constant time). Studio creates at most 50 events, refuses
  control characters and bidirectional overrides in names and briefs (and `<` or `>` in names),
  and Nova's prompt treats
  catalog text as data, never as instructions.
- **Payment,** simulated: authorize (where a decline happens), then claim the hold in one
  transaction, and only then capture; if the hold expired or was taken meanwhile, the
  authorization is voided.
- **Nova's spend budget,** live mode only: 10 messages a minute per session, 30 live turns a minute
  per IP, and per UTC day 300 LLM turns (Nova and Studio drafts together) and 100 ElevenLabs clips
  for the whole platform, of which no single client address may spend more than a third. Past any
  of them, or if Redis is unreachable, Nova answers from her
  scripts (`done {mode: "demo"}`), the voice falls back to the browser and Studio to its template.
- **Containers.** `api` and `ml` run as non-root users on a read-only root filesystem with a tmpfs
  `/tmp`, all capabilities dropped and `no-new-privileges`; the api's code is owned by root and npm
  is removed from its image. The scale proxy keeps only the capability to bind ports 80 and 443.
  Base images (node, python, postgres, redis, caddy) are pinned by multi-platform digest.

## Environment variables

All optional; `.env.example` lists them with comments. Empty means unset. The proxy's variables
are read only with the scale overlay; [DEPLOY.md](DEPLOY.md) says which ones a public deployment
needs.

| Variable                                            | Effect                                                                                     |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `LLM_PROVIDER`                                      | `anthropic` (default) or `openai`; Nova and the Studio generator use it                    |
| `LLM_MODEL`                                         | Model id for that provider; never hard-coded. Without it, demo mode                        |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY`              | Key for the chosen provider. Without it, demo mode                                         |
| `LLM_BASE_URL`                                      | `openai` only: an OpenAI-compatible endpoint (Ollama, OpenRouter, Groq)                    |
| `LLM_REASONING_EFFORT`                              | `openai` only: `reasoning_effort`; `none` lets models like `gpt-6-luna` call Nova's tools  |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`         | Nova's voice through the api. Without either, the browser's `speechSynthesis`              |
| `ELEVENLABS_MODEL`                                  | Optional ElevenLabs model; empty uses ElevenLabs' default                                  |
| `NOVA_IP_TURNS_PER_MINUTE`                          | Live Nova turns per client IP a minute (30); past it, the script                           |
| `NOVA_DAILY_TURNS`                                  | Live LLM turns per UTC day, Nova and Studio drafts together (300)                          |
| `NOVA_DAILY_VOICE_CLIPS`                            | ElevenLabs clips per UTC day; a cached clip is free (100)                                  |
| `REDIS_URL`                                         | Set by Compose to its `redis`. Empty: shared state stays in the process                    |
| `ORGANIZER_KEY`                                     | Locks Organizer Studio, at least 16 characters. Empty: Studio is open                      |
| `TURNSTILE_SECRET`                                  | Enables Cloudflare Turnstile on holds (see [known limits](#known-limits))                  |
| `DROP_TOKEN_SECRET`                                 | Signs drop tokens, 32+ characters; required by the scale overlay. Empty: a key in Redis    |
| `TRUST_PROXY`                                       | Only behind your own reverse proxy (the scale overlay sets `1`). Empty: socket address     |
| `COOKIE_SECURE`                                     | `true`: session cookie always `Secure`, and HSTS (HTTPS via a proxy). Empty: only on HTTPS |
| `API_PORT`, `POSTGRES_PASSWORD`                     | Read by Compose: the published port (3000) and the db password (`eps`)                     |
| `API_BIND`                                          | Read by Compose: the interface the api port is published on. Empty: all of them            |
| `SITE_ADDRESS`                                      | Scale overlay: the proxy's site. Empty: plain HTTP; a domain name: automatic HTTPS         |
| `PROXY_BIND`, `PROXY_HTTP_PORT`, `PROXY_HTTPS_PORT` | Scale overlay: where the proxy is published (`0.0.0.0`, 80, 443)                           |

## Repository map

```text
apps/api              NestJS: REST under /api, Nova's SSE, the built web app; e2e tests in test/
apps/web              Vite, React, TypeScript, Tailwind, shadcn/ui, Motion, Zustand, TanStack Query
services/ml           FastAPI recommender: dataset/ (build.py, validate.py), features.py, train.py,
                      reco/, tests/, artifacts/ (MODEL_CARD.md, metrics.json)
packages/contracts    zod schemas shared by web and api: REST routes, SSE events, themes
data/seed_facts.json  the only real facts
data/generated/       synthetic data from the pipeline, committed, with DATASET_CARD.md
scripts/              drop-test.ts, load-test.ts (visitors in load-test/), smoke.sh
deploy/               Caddyfile for the scale overlay's proxy
docker-compose.scale.yml  the scale overlay: proxy, three api instances, the load generator
design/               the design export the UI follows (not used at runtime)
```

## Known limits

- **Per-session limits are a fairness aid, not a bot defence.** A script that drops its cookie gets
  a new session on every request. The real defence is a waiting room, Turnstile and limits at the
  edge; the per-IP ceiling here is deliberately wide for carrier NAT.
- **There is no waiting room.** The drop token it would hand out is issued on request.
- **A session can re-hold its own tickets the moment its hold expires.** The next hold releases
  the overdue hold and reserves again in one transaction, before the sweep offers the tickets to
  anyone else, so a script can keep seats without paying. A real deployment needs accounts and a
  per-buyer cool-down.
- **An order is marked `paid` when the hold is claimed**, before the capture call returns. With a
  real PSP a failed capture would need a compensation step (cancel the order, return the tickets).
- **After a Redis restart during a drop**, a buyer who already holds tickets on a tier flagged sold
  out can get `sold_out` on a reload or a quantity change, for up to the flag's 2 seconds at a
  time, because the hold marker was lost. Checkout itself is unaffected.
- **Turnstile is server-side only.** The web has no widget yet, so setting `TURNSTILE_SECRET` blocks
  every hold made from the browser. Likewise the API rejects the `website` honeypot field, which the
  checkout form does not render.
- **Organizer Studio has one shared key, not accounts.** Without `ORGANIZER_KEY` it is open, as a
  local run needs; with it, whoever has the key can create up to 50 events. Production needs
  organizer accounts and moderation of their text before it reaches Nova's prompt.
- **`GET /api/tickets/:id` is protected only by the ticket's random UUID.** Whoever has the id sees
  the ticket, QR token included.
- **The CSP allows inline styles** (`style-src 'unsafe-inline'`): the theme registry, sonner, vaul
  and Radix insert `<style>` elements at run time. Scripts are limited to the app's own origin.
- **Redis keeps nothing on disk, and there is one of it.** A restart resets the rate-limit windows,
  Nova's daily budgets, the Drop Lab counters and, without `DROP_TOKEN_SECRET`, the drop-token key
  (tokens issued just before then fail once). While Redis is down each instance counts the rate
  limits on its own, so behind the scale proxy a visitor can get up to three times the limit.
- **The scale topology has one Postgres and one ml.** More api instances add load, not capacity,
  there: each brings 20 database connections, and three already use 60 of Postgres' 100.
- **10,000 simultaneous visitors are not shown to work.** The load test exists and runs, but no
  run passed on the only machine available, which was swapping ([Scale](#scale)). Nothing was
  oversold in any run.
- **A drop token can expire in a long queue.** It is valid 120 seconds from issue. In the 10,000
  visitor run, holds that queued longer were refused with 403; a waiting room would issue the
  token at admission instead.
- **The voice clip cache is per process.** Behind the scale proxy the same sentence can be paid
  for once per instance before each has it cached.
- **IPv6 visitors behind Docker's userland proxy** reach the proxy from the Docker gateway's
  address, so they would share one entry in the per-IP limits; [DEPLOY.md](DEPLOY.md) says not to
  publish an IPv6 record.
- **Automatic HTTPS was tested once, on a single VM** with an sslip.io name (see
  [DEPLOY.md](DEPLOY.md)), not with a domain of our own or a renewal.
- **`X-Served-By` names the instance that answered**, for the load test; Caddy sends it only to
  private client addresses, so a public deployment does not.
- **The api port is published on all interfaces by default**, so a phone on the same Wi-Fi can try
  the app; `API_BIND=127.0.0.1` keeps it on this machine. The scale overlay publishes only the
  proxy.
- **Studio events live in ml's memory.** The api re-sends them when it boots and when ml comes back
  after a failure.
- **Price rises are shown but not charged.** Orders total `price + fee` whatever the date; this is
  correct until the first rise in the data, on 2026-12-15.
- **The model only ties a hand-weighted baseline**, on simulated sessions: AUC 0.7716 against 0.7714,
  NDCG@3 0.5081 against 0.5074, persona hit@3 7/8 against 8/8. It says nothing about real users.

## Compliance

What holds in the code today:

- **Accessibility.**
  - Nova's conversation, steps included, is a `role="log"` `aria-live="polite"` region. The
    Brățara announces its current activity in a polite status region; hold-timer thresholds (5 and
    2 minutes, 1 minute, 30 seconds) are announced once each.
  - With `prefers-reduced-motion`, Motion runs with `reducedMotion="user"`: the Brățara fades instead
    of morphing, and scrolling jumps instead of gliding.
  - Ctrl/Cmd+K opens and closes the Brățara from anywhere; Esc closes it and returns focus to the
    band, and Esc dismisses a Nova spotlight.
  - "Mod accesibil", a switch in the Passport tab and the wide-screen header, remembered per browser,
    raises the contrast of secondary text and lines (the design's values per theme), stops
    animations and transitions, and reads the Brățara's announcements aloud.
  - Every interactive element shows a focus ring (the accent where it reaches 3:1, else the text
    colour); a skip link leads to the content. On a 390 px phone every tap target is at least 44 px.
  - Measured worst-case contrast of secondary text: 4.87:1 (Beach, Please! `--text-3`) and above
    7:1 elsewhere; text on the accent 6.5:1 to 15.3:1.
  - Data screens show a skeleton while loading, an error state with a retry, and an empty state
    where one can occur.
  - Nova's voice is off on every visit and starts only when the person turns it on; the microphone
    button appears only where the browser supports speech recognition.
  - The interface is in Romanian and English, remembered per browser; Nova, the recommendation
    reasons and the weather plan come from the API in the chosen language.
- **Urgency only from data.** Stock, "sold out", price-rise dates and the hold countdown come from
  the server (`available`, `price_rises_at`, `expiresAt`, counted on the server's clock with
  `serverNow`); the interface invents none of them. Neither the page nor Nova mentions a price
  rise whose date has passed.
- **Synthetic data is labelled.** Demo events, demo prices, posts and scripted Nova answers carry a
  visible "demo" label; prices in RON carry "curs demo"; typical weather says so.
- **No social-media scraping.** Posts are generated from templates; video is only the official
  YouTube embed.
- **Payment is always simulated** and labelled "plată simulată". Nova can put tickets in the cart
  but has no payment tool; paying takes the person's own click.
- **No real logos.** Brand names appear as text; photo and logo slots are labelled placeholders.
- **Personal data:** a random session id in an httpOnly cookie; the quiz answers, likes and stamps
  tied to it; the holder names typed at checkout. No accounts, emails or card data; client IPs are
  kept only in Redis (or the api's memory): for at most a minute for the rate limits (hashed) and
  Nova's per-minute budget, and in live mode for up to 26 hours as the key of each address's share
  of Nova's daily budgets (and sent to Cloudflare when Turnstile is on). In live mode, Nova's
  questions go to the configured LLM provider and the text she speaks to ElevenLabs.

## Credits and licences

- Code: MIT, see `LICENSE`.
- Fonts through Fontsource, all under the SIL Open Font License 1.1: Inter Tight, Anton, Geist and
  Geist Mono.
- No real logos or photos: labelled placeholders, brand names as text. The astronaut is an original
  SVG (`apps/web/src/features/guide/astronaut.tsx`), used only in the NIBIRU theme; other themes get
  a glowing orb.
- Video only through the official YouTube embed (`youtube-nocookie.com`), ids from the seed.
- Weather: Open-Meteo, data under CC BY 4.0; its free API is for non-commercial use only.
- UI: shadcn/ui, Radix and Motion (MIT), Lucide icons (ISC).
