# EPS Next: context pentru Claude Code

Prototip pentru proba de 48h, rolul de CTO la EPS (motorul de ticketing din spatele Beach, Please! și Nibiru).
Termen: miercuri, 2 decembrie 2026, 23:59. Predarea se face ca **arhivă încărcată**, deci proiectul trebuie să
pornească pe laptopul evaluatorului dintr-o singură comandă.

Planul pas cu pas e în `PLAN.md`. Execută **un singur pas odată** sau **în paralel**, în ordine, și oprește-te după testul lui de
acceptare. Interfața e în română și engleză (i18n); codul, numele și comentariile sunt în engleză.

## Ce demonstrăm

Un parcurs de la curios la client, pe o platformă white-label:

1. Vibe quiz și vibe swipe, apoi recomandări explicate (serviciu ML în Python).
2. Nova, ghid agentic: pași vizibili, spotlight pe interfață, adaugă în coș.
3. Plan după vreme (Open-Meteo, cu rezervă offline).
4. Rezervare atomică de 10 minute, checkout pe un ecran, bilet viu.
5. Testul de drop: 5.000 de cereri pentru 100 de bilete, zero vândute în plus.
6. Pașaport cu 5 ștampile.
7. Două teme de brand pe același motor (Nibiru, Beach, Please!) și una aleasă în Organizer Studio.

„Brățara” e elementul persistent în care apar toate.

## Reguli care nu se negociază

- `docker compose up --build` dintr-un unzip curat pornește tot, fără pași manuali.
- Fără cheie de API și fără internet, aplicația rulează în **mod demo**: Nova pe trasee scriptate, vremea din
  fișierul local, vocea pe `speechSynthesis`, fonturile din pachete npm, video-ul înlocuit cu un poster local.
- Niciun secret în repo. `.env.example` da, `.env` nu.
- Doar `data/seed_facts.json` conține fapte reale. Restul e sintetic, generat de `services/ml/dataset/build.py`,
  și e etichetat „demo” în interfață. Nu inventa artiști în lineup-ul 2027.
- Fără scraping de rețele sociale. Video doar prin embed oficial YouTube.
- Fără logouri sau mascote reale: loc etichetat sau numele ca text. Astronautul e un SVG original, doar în tema Nibiru.
- Fără urgență falsă: numărătorile și stocurile afișate vin din date, nu din interfață.
- Nova poate pune bilete în coș, dar nu plătește. Plata cere un click al omului și e marcată „plată simulată”.
- Nu adăuga funcții care nu sunt în `PLAN.md`. Dacă un pas depășește timpul alocat cu 50%, aplică regula lui
  „Taie” și mergi mai departe.
- După fiecare pas: testul de acceptare trece, apoi commit în engleză, după Conventional Commits
  (`feat(api): ...`, `fix(web): ...`, `chore: ...`, `docs: ...`), cu `Plan step: S<n>` în corpul mesajului.
- Folosește versiunile stabile curente ale pachetelor. Nu fixa versiuni din memorie fără să le verifici.

## Arhitectură

Patru containere, o singură comandă. Doar `api` e expus în afară.

| Serviciu | Tehnologie | Port | Rol |
| --- | --- | --- | --- |
| `db` | PostgreSQL 16 | intern | sursa de adevăr: catalog, inventar, comenzi, profiluri |
| `redis` | Redis | intern, 6379 | stare comună între instanțele `api`: contoare, bugete, cache, steagul „epuizat” |
| `ml` | Python, FastAPI, scikit-learn, numpy | intern, 8000 | recomandări: vectori, re-ranker, explicații |
| `api` | NestJS; servește și build-ul Vite | 3000 | tot ce vede browserul: REST, SSE, fișiere statice |

```
apps/web              Vite + React + TS, Tailwind, shadcn/ui, Motion, Zustand, TanStack Query
apps/api              NestJS: catalog, reco (proxy spre ml), agent, weather, inventory, orders, passport, organizer
services/ml           FastAPI; dataset/ (build.py, validate.py), features.py, train.py, app.py, tests/
packages/contracts    scheme zod partajate de web și api: rute REST și evenimente SSE
data/seed_facts.json  fapte reale
data/generated/       ieșirea pipeline-ului de date (comisă în repo)
scripts/              drop-test, load-test, smoke, zip
deploy/               Caddyfile pentru proxy-ul din docker-compose.scale.yml
```

## Contracte

REST, toate sub `/api`:

| Rută | Ce face |
| --- | --- |
| `GET /health` | starea `db`, `ml` și `redis` |
| `GET /events`, `GET /events/:id` | catalog, cu tier-uri, preț total și tema evenimentului |
| `POST /profile` | salvează răspunsurile din quiz pentru sesiune |
| `POST /interactions` | like, skip, click, save |
| `POST /reco` | cere recomandări de la `ml` și întoarce itemi cu scor și motive |
| `POST /agent/stream` | SSE cu pașii și acțiunile lui Nova |
| `POST /agent/speech` | vocea lui Nova: proxy spre ElevenLabs, audio în flux; 204 fără cheie |
| `GET /weather?eventId=` | prognoză sau „tipic pentru perioadă”, plus planul generat din reguli |
| `POST /holds`, `POST /holds/:id/extend`, `DELETE /holds/:id` | rezervare de 10 minute; o singură prelungire de 5 minute; același tier și aceeași cantitate întorc rezervarea activă |
| `POST /orders` | comandă din rezervare, cu antet `Idempotency-Key`; plată simulată |
| `GET /tickets/:id` | biletul viu |
| `GET /passport` | ștampile și nivel, calculate pe server din evenimente |
| `POST /organizer/events` | brief, accent și nume, apoi eveniment nou cu tier-uri |
| `GET /drops/stats` | contoare pentru Drop Lab |

Serviciul `ml`: `GET /health`, `POST /recommend`, `POST /items` (adaugă sau actualizează un item), `GET /model`
(fișa modelului: trăsături, ponderi învățate, metrici).

Evenimente SSE ale lui Nova: `step {id, label, status}`, `ui {tool, args}`, `text {delta}`, `done {}`.

- Unelte de date, rulate pe server: `search_events`, `get_prices`, `get_weather`, `recommend`.
- Unelte de interfață, executate de client: `spotlight(targetId, text)`, `scroll_to(sectionId)`,
  `open_event(eventId)`, `add_to_cart(tierId, qty)`, `show_weather_plan(eventId)`.
- Cel mult 5 apeluri pe tur, timeout de 8 secunde, apoi traseul scriptat.
- Providerul vine din `LLM_PROVIDER` (`anthropic` sau `openai`; `LLM_BASE_URL` pentru endpoint-uri compatibile cu
  OpenAI), modelul din `LLM_MODEL`; nimic din cod. Fiecare adaptor folosește SDK-ul oficial al providerului.
- Fără cheie pentru providerul ales: mod demo, cu același flux SSE.

## Model de date

```sql
organizers(id, name, theme jsonb)
events(id, organizer_id, theme jsonb, name, kind, zone, starts_at, ends_at, tags text[], min_age, description, demo bool)
ticket_tiers(id, event_id, organizer_id, name, price_cents, fee_cents,
             capacity, available CHECK (available >= 0), price_rises_at)
holds(id, tier_id, session_id, qty, status, expires_at, extended bool)
orders(id, organizer_id, hold_id UNIQUE, idempotency_key UNIQUE, total_cents, status, created_at)
tickets(id, order_id, holder_name, qr_token)
posts(id, event_id, kind, caption, tags text[], synthetic bool)
profiles(session_id, answers jsonb, liked text[], disliked text[], budget_eur)
passport_events(id, session_id, kind, created_at)
```

Rezervarea, într-o singură tranzacție:

```sql
UPDATE ticket_tiers SET available = available - $2
 WHERE id = $1 AND available >= $2 RETURNING available;   -- niciun rând = 409, fără INSERT
INSERT INTO holds (tier_id, session_id, qty, status, expires_at)
VALUES ($1, $3, $2, 'active', now() + interval '10 minutes');
```

Tema unui ecran: `event.theme`, altfel `organizer.theme`, altfel tema `platform`.

## Teme

Valorile sunt în `data/seed_facts.json`, la cheia `themes` (`nibiru`, `beach-please`, `platform`). Se aplică drept
variabile CSS pe `[data-theme]`; Tailwind citește variabilele. Nicio culoare de brand scrisă direct în componente.

| Token | Nibiru | Beach, Please! |
| --- | --- | --- |
| accent | `#FFA0D1`, text negru pe el | `#00FF00`, text negru pe el |
| suprafețe | `#111111`, `#0A0A0A` | `#161816`, `#0C0D0C` |
| font de titlu | Inter Tight 700, majuscule, `-0.02em` | Anton, majuscule, foarte mare |
| font de corp | Inter Tight | Geist |
| alertă | `#F4C85D` | `#FF6A60` |
| ghid | astronaut | punct luminos |

## Brățara

- Trei mărimi: compactă, activitate (un rând viu), extinsă (filele „Nova”, „Pașaport”, „Bilet”).
- Telefon: sus, centrat, sub safe area; extinsă devine bottom sheet de 85%. Laptop: în header; extinsă devine
  panou de 440 px; `Ctrl/Cmd+K` o deschide.
- O singură activitate odată, în ordinea: cronometrul rezervării, sala de așteptare, Nova, alerte, recompense, repaus.
- Se extinde singură cel mult o dată la 20 de secunde. Nu acoperă niciodată un buton principal. La checkout
  arată doar cronometrul, calculat din `expiresAt` de pe server.
- Dunga ia culoarea nivelului din `theme.levels`; închizătoarea poartă numele brandului.
- `prefers-reduced-motion`: fade în loc de morfare. Pașii lui Nova stau într-o regiune `aria-live="polite"`.

## Convenții

- TypeScript strict. Validare cu zod la marginea API-ului, din `packages/contracts`.
- SQL brut pentru rezervare și pentru expirarea rezervărilor; restul, cu ORM-ul ales în S1.
- Teste doar pe căile critice: rezervare și comenzi (api), `/recommend` și metrici (ml). Fără teste de UI.
- Python: fără torch și fără modele descărcate la rulare. Totul se antrenează în câteva secunde la build.
- Fiecare etichetă „demo”, „plată simulată” sau „tipic pentru perioadă” e vizibilă pe ecran, nu doar în cod.

## Comenzi

`make up`, `make data`, `make train`, `make seed`, `make test`, `make drop-test`, `make smoke`, `make zip`.
Pentru topologia cu proxy și trei instanțe: `make scale-up`, `make load-test`, `make scale-down`.

## „Gata” înseamnă

Testul de acceptare al pasului trece, `make smoke` e verde, nu există erori în consola browserului pe fluxul
curios → client, iar commit-ul e făcut.

## Decizii luate pe parcurs

Luate de autor la S0 (1 decembrie 2026). Au aceeași greutate ca restul fișierului.

- **Moneda.** Prețurile și bugetele se stochează în EUR, în cenți, ca în seed (`public_price.full_eur`,
  `budget_eur`). Interfața afișează RON, ca în design, la un curs fix definit într-un singur loc și etichetat
  „curs demo” pe ecran.
- **Tema `platform`** e varianta deschisă din `design/project/eps-tokens.css` (fundal alb, Geist, accent
  `#5E5E5E`). În S5 se actualizează `themes.platform` din seed după design, ca valorile să rămână într-un loc.
- **Designul față de reguli.** `design/` dă aspectul; unde se bate cu acest fișier, câștigă acest fișier: id-ul
  temei e `beach-please` (designul scrie `beach`), suprafețele Beach sunt `#161816` / `#0C0D0C` (designul le
  inversează), fonturile vin din pachete npm (designul le ia de pe Google Fonts).
- `design/project/uploads/` (capturi de pe site-urile reale, cu logouri) rămâne local și nu se comite.
- **Nova, mai mulți provideri** (decizie la S0): port `LlmProvider` cu adaptoare `anthropic` și `openai`
  (compatibil), în loc de un singur provider.
- **Vocea lui Nova** ocupă S14: ElevenLabs prin proxy pe server, rezervă `speechSynthesis`, microfon prin Web
  Speech acolo unde există. Opțională, pornită de om, fără autoplay.
- **Calitatea codului:** module mici, pe funcționalități; fișiere scurte (țintă sub 150 de rânduri, niciunul peste
  250); comentarii doar pentru un „de ce” neevident; fără cod mort.
- **Documentația** pentru evaluatori (`README.md`, `ARCHITECTURE.md`) e în engleză, ca restul codului
  (decizie la S15b).
- **Numele brandului** stă în seed, la `themes.<id>.name` (`NIBIRU`, `Beach, Please!`, `EPS`). Web și api îl
  citesc de acolo; nimeni nu-l scrie în cod.
- **Ștampilele** (decizie la S8), după designul pașaportului. Serverul scrie câte un rând în `passport_events` per
  sesiune și tip, o singură dată; clientul doar citește `GET /passport`.

  | Ștampilă | Id | Când o scrie serverul |
  | --- | --- | --- |
  | Aterizare | `landing` | primul `POST /reco` |
  | Universul tău | `universe` | `POST /profile` cu cel puțin un răspuns |
  | Plan de zbor | `flight_plan` | `GET /weather?eventId=` (planul de pe pagina evenimentului) |
  | Echipaj | `crew` | `POST /holds` reușit, cu `qty >= 2` |
  | Îmbarcare | `boarding` | `POST /orders` reușit (biletul e emis) |

  Nivelul: 5 ștampile → 4, cel puțin 3 → 3, cel puțin 2 → 2, altfel 1.

Luate de autor pe 2 decembrie 2026, după review-ul final (pașii S17–S19 din `PLAN.md`):

- **Redis, al patrulea container.** Ține starea care altfel ar sta în memoria unei singure instanțe `api`:
  contoarele de rate limit, bugetul lui Nova, contoarele din Drop Lab, secretul tokenurilor de drop, un cache scurt
  pentru catalog și vreme și steagul „epuizat” pe tier (2 secunde), ca cererile pierdute dintr-un drop să
  primească 409 fără să atingă Postgres. Postgres rămâne singurul loc în care se vând bilete. Fără `REDIS_URL`
  (teste, `pnpm dev`) aceleași porturi au implementări în memorie. Dacă Redis cade, cache-ul și steagul lasă
  cererea să treacă spre Postgres, iar Nova trece pe traseele scriptate.
- **Rezervarea la reîncărcare.** `POST /holds` pentru același tier și aceeași cantitate întoarce rezervarea activă
  a sesiunii, cu termenul ei. Cu altă cantitate o înlocuiește, dar moștenește termenul și prelungirea. O
  reîncărcare nu dă timp în plus.
- **Bugetul lui Nova.** Cu chei: 10 mesaje pe minut pe sesiune, 30 pe minut pe IP și un plafon zilnic global
  (`NOVA_DAILY_TURNS`, implicit 300; `NOVA_DAILY_VOICE_CLIPS`, implicit 100). Peste plafonul pe IP sau cel zilnic,
  Nova răspunde din traseele scriptate (`done {mode:'demo'}`), vocea trece pe `speechSynthesis`, iar Studio pe
  șablon. Adăugat de Claude după review-ul critic, de confirmat de autor: o singură adresă IP nu poate consuma
  mai mult de o treime din fiecare plafon zilnic.
- **Scalare și deploy.** `docker-compose.scale.yml` adaugă peste fișierul de bază un proxy (singurul expus) și
  trei instanțe `api`. E aceeași topologie pentru `make load-test` (10.000 de vizitatori simultan) și pentru
  demo-ul public pe un VM, unde proxy-ul face și HTTPS. `docker compose up --build` rămâne comanda evaluatorului.
  Overlay-ul cere `DROP_TOKEN_SECRET`. Măsurat pe 2 decembrie, pe laptopul de 8 GB: niciun bilet vândut în plus,
  dar nicio rulare fără cereri eșuate; testul trebuie repetat pe o mașină care nu face swap (detalii în README).
- **Securitate.** Antete de securitate și CSP pe toate răspunsurile. `ORGANIZER_KEY` (opțional) închide Studio pe
  un deploy public, iar numărul de evenimente create e plafonat. Plata simulată se autorizează, rezervarea se
  revendică, abia apoi plata se încasează; altfel se anulează. `API_BIND` alege interfața pe care e publicat
  portul. Imaginile de bază sunt fixate prin digest.

## Unelte pentru agenți

- MCP: `shadcn` și `motion` (documentația Motion și generatorul de arcuri, `mcp.motion.dev`) în `.mcp.json`.
- Plugin-uri (`.claude/settings.json`): `frontend-design`, `typescript-lsp`, `pyright-lsp`, `playwright`,
  `context7` din directorul Anthropic; `nestjs@nestjs` (oficial NestJS).
- Skill-uri în `.claude/skills/`, fixate în `skills-lock.json`: `shadcn`, `vercel-react-best-practices`,
  `vercel-composition-patterns`, `web-design-guidelines`, `supabase-postgres-best-practices`, `scikit-learn`
  (modificat local, vezi secțiunea „Provenance” din skill).
