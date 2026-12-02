# EPS Next

White-label ticketing prototype for EPS, the engine behind Beach, Please! and NIBIRU.

- **Run:** `docker compose up --build` (or `make up`), then open http://localhost:3000. No `.env`,
  key or internet connection is needed: without them the app runs in [demo mode](#demo-mode).
- **Real:** only `data/seed_facts.json` (venue, 2027 dates, Galaxia's public price, sources).
  **Synthetic:** the rest of `data/generated/`, built by `services/ml/dataset/build.py`, labelled "demo".
- **Keys:** `cp .env.example .env`, set `LLM_PROVIDER`, `LLM_MODEL` and that provider's API key, and
  `ELEVENLABS_API_KEY` + `ELEVENLABS_VOICE_ID` for Nova's voice. Then run the same command again.

How it is built and why: [ARCHITECTURE.md](ARCHITECTURE.md). The recommender:
[MODEL_CARD.md](services/ml/artifacts/MODEL_CARD.md). The data:
[DATASET_CARD.md](data/generated/DATASET_CARD.md).

Needs Docker with Compose 2.24 or newer. On the host, `make drop-test` also needs Node 24+,
`make test-api` Node and pnpm 12, and `make data`, `train` and `test-ml` need `python3`.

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
   timer. Type four holder names, pick a plan and a method, press "Plătește …". The payment is
   simulated and labelled so; a demo checkbox makes it decline.
7. **Live ticket** `/ticket/:id`: QR code, countdown and day plan in the event's theme.
8. **Pașaport** `/passport`: the five stamps the server recorded along the way, and the level.
9. **Theme switch**: open Beach, Please! 2027 (from `/universe`, or `/e/beach-please-2027`). The
   whole interface, Brățara included, turns from pink to green.
10. **Organizer Studio** `/studio`: write a brief, pick an accent and a name; the page and the
    Brățara retint live. "Generează evenimentul" creates the organizer, a demo event and 3 tiers.
11. **Drop Lab** `/lab/drop`: live counters from `GET /api/drops/stats`. Run `make drop-test` in a
    terminal and watch them move.

## Make targets and tests

`make help` lists them.

| Target           | What it does                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| `make up`        | `docker compose up --build`, detached, and waits until db, ml and api are healthy                |
| `make smoke`     | Checks that `/api/health` reports db and ml `ok` and that `/` serves the web app                 |
| `make drop-test` | 5,000 hold requests for 100 tickets against the running stack, then checks Postgres              |
| `make seed`      | Re-runs the idempotent seed inside the api container (the api also seeds an empty db at boot)    |
| `make test`      | `make test-api` and `make test-ml`                                                               |
| `make test-api`  | api tests on a throwaway Postgres per file (Testcontainers, needs Docker)                        |
| `make test-ml`   | ml tests in `services/ml/.venv`                                                                  |
| `make data`      | Regenerates and validates `data/generated/`; the output is byte-identical to the committed files |
| `make train`     | Retrains the recommender into `services/ml/artifacts/`, model card included                      |
| `make zip`       | Builds `eps-next.zip` from committed files only                                                  |

Tests cover only the critical paths. **api: 34 tests in 7 files**: holds (50 parallel holds on 10
tickets, one active hold per session and tier, expiry and the tier-by-tier sweep, extension,
release, drop token, honeypot), orders (idempotency, double orders, declined payment, checkout
speed, live ticket), passport stamps, Organizer Studio (ASCII ids), weather, guards (default rate
limit, cross-site writes, JSON-only bodies) and Nova (every demo trace parses, past price rises).
**ml: 10 tests**: held-out metrics, `/recommend` (ranking, reasons, exclusions, weather penalty,
latency) and `/items`.

## Drop test

`make drop-test`, against a running stack, resets the drop tier `nebula-x-2027-ultra-vip` to 100
tickets and sends 5,000 `POST /api/holds` from 5,000 distinct sessions, 500 at a time. Each visitor
first takes its drop token, as it would from the waiting room. The script then reads Postgres: it
passes only with exactly 100 created and 4,900 sold-out answers, 100 active holds, `available = 0`,
no 5xx and nothing oversold.

Runs on 2 December 2026, MacBook with 8 GB RAM, Docker Desktop, on a stack started from a clean
unzip of `eps-next.zip` at the final commit. Run 1 came straight after the image build, with the
host still busy; runs 2 to 4 followed on a quiet host:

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
of the same tier waits for that tier's row lock. Overselling is impossible by construction: the
only statement that takes tickets is `UPDATE ... SET available = available - $2 WHERE id = $1 AND
available >= $2`, which re-checks the stock on the newest row under the lock, and
`CHECK (available >= 0)` backs it up. [ARCHITECTURE.md](ARCHITECTURE.md#the-atomic-hold) has the
details.

## Environment variables

All optional; `.env.example` lists them with comments. Empty means unset.

| Variable                                    | Effect                                                                           |
| ------------------------------------------- | -------------------------------------------------------------------------------- |
| `LLM_PROVIDER`                              | `anthropic` (default) or `openai`; Nova and the Studio generator use it          |
| `LLM_MODEL`                                 | Model id for that provider; never hard-coded. Without it, demo mode              |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY`      | Key for the chosen provider. Without it, demo mode                               |
| `LLM_BASE_URL`                              | `openai` only: an OpenAI-compatible endpoint (Ollama, OpenRouter, Groq)          |
| `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` | Nova's voice through the api. Without either, the browser's `speechSynthesis`    |
| `ELEVENLABS_MODEL`                          | Optional ElevenLabs model; empty uses ElevenLabs' default                        |
| `TURNSTILE_SECRET`                          | Enables Cloudflare Turnstile on holds (see [known limits](#known-limits))        |
| `DROP_TOKEN_SECRET`                         | Signs drop tokens, at least 32 characters. Empty: a random key per process       |
| `TRUST_PROXY`                               | Only behind your own reverse proxy. Empty: rate limits key on the socket address |
| `COOKIE_SECURE`                             | `true`: session cookie always `Secure` (HTTPS via a proxy). Empty: only on HTTPS |
| `API_PORT`, `POSTGRES_PASSWORD`             | Read by Compose: the published port (3000) and the db password (`eps`)           |

## Repository map

```text
apps/api              NestJS: REST under /api, Nova's SSE, the built web app; e2e tests in test/
apps/web              Vite, React, TypeScript, Tailwind, shadcn/ui, Motion, Zustand, TanStack Query
services/ml           FastAPI recommender: dataset/ (build.py, validate.py), features.py, train.py,
                      reco/, tests/, artifacts/ (MODEL_CARD.md, metrics.json)
packages/contracts    zod schemas shared by web and api: REST routes, SSE events, themes
data/seed_facts.json  the only real facts
data/generated/       synthetic data from the pipeline, committed, with DATASET_CARD.md
scripts/              drop-test.ts, smoke.sh
design/               the design export the UI follows (not used at runtime)
```

## Known limits

- **Payment runs before the hold is claimed.** Fine for a simulated payment. With a real PSP:
  claim the hold first (a `paying` status, or a pending order under the `hold_id` UNIQUE), pass the
  idempotency key to the PSP, then finalise.
- **Organizer Studio is open to anyone.** Anyone with a session can create an organizer and an
  event; the route is only rate-limited, and everything it creates is labelled "demo". In
  production it needs authentication, a cap on how much one account creates, and moderation of
  its text before that text reaches Nova's prompt.
- **No global budget for paid APIs.** With keys, LLM and ElevenLabs spend is bounded only by the
  per-session rate limits, not by a total.
- **Per-session limits are a fairness aid, not a bot defence.** A script that drops its cookie gets
  a new session on every request. The real defence is a waiting room, Turnstile and limits at the
  edge; the per-IP ceiling here is deliberately wide for carrier NAT.
- **Rate limits and the Drop Lab's response counters live in memory**, per api instance. Several
  instances would each count on their own.
- **`GET /api/tickets/:id` is protected only by the ticket's random UUID.** Whoever has the id sees
  the ticket, QR token included.
- **Studio events live in ml's memory.** The api re-sends them when it boots and when ml comes back
  after a failure.
- **Price rises are shown but not charged.** Orders total `price + fee` whatever the date; this is
  correct until the first rise in the data, on 2026-12-15.
- **The model only ties a hand-weighted baseline**, on simulated sessions: AUC 0.7716 against 0.7714,
  NDCG@3 0.5081 against 0.5074, persona hit@3 7/8 against 8/8. It says nothing about real users.
- **Turnstile is server-side only.** The web has no widget yet, so setting `TURNSTILE_SECRET` blocks
  every hold made from the browser. Likewise the API rejects the `website` honeypot field, which the
  checkout form does not render.
- **There is no waiting room.** The drop token it would hand out is issued on request.
- **No security headers** (CSP, HSTS) are set.
- **The port is published on all interfaces**, so the app can be tried from a phone on the same
  Wi-Fi. On a shared network, bind it to the host only (`127.0.0.1:${API_PORT:-3000}:3000`).
- **Base images use version tags, not digests** (`postgres:16-alpine`, `node:26-alpine`,
  `python:3.15-slim`), so a rebuild can pull a newer patch release.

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
  kept only in memory, for rate limits (and sent to Cloudflare when Turnstile is on). In live mode, Nova's questions go to the configured LLM
  provider and the text she speaks to ElevenLabs.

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
