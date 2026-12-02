# PLAN.md: ordinea de execuție în Claude Code

**Cum îl folosești.** Pui `CLAUDE.md`, `PLAN.md` și `seed_facts.json` în rădăcina unui repo gol, deschizi Claude
Code acolo și spui:

> Citește CLAUDE.md, apoi execută pasul S0 din PLAN.md și oprește-te după testul de acceptare.

Repeți pentru fiecare pas. Nu cere doi pași într-un singur mesaj.

**Două sesiuni în paralel, după S1.** Sesiunea A lucrează pe date, ML și API. Sesiunea B lucrează pe web. Fiecare
are worktree-ul ei (`git worktree add ../eps-web -b web`), iar după fiecare pas trecut faci merge în `main`.
Contractele din `packages/contracts` se scriu în S1, înainte să desparți sesiunile, ca B să poată lucra pe date
simulate până ajunge A.

Dacă nu vrei două sesiuni, rulezi pașii în ordinea numerelor și renunți la S14.

## Orar

| Interval | Sesiunea A: date, ML, API | Sesiunea B: web | Tu |
| --- | --- | --- | --- |
| Marți 20:00–20:15 | S0 | | Rulezi promptul în Claude Design |
| 20:15–21:15 | S1 | | Iterezi designul, exporți în `design/` |
| 21:15–22:15 | S2 | S5 (până la 00:30) | |
| 22:15–23:00 | S3 | S5 | |
| 23:00–00:30 | S4 | S5 | |
| 00:30–01:00 | | | Merge în `main`, `make smoke` |
| 01:00–07:00 | | | Somn |
| Miercuri 07:00–09:00 | S6 | S8 | |
| 09:00–10:00 | S7 | S9b (până la 11:30) | |
| 10:00–11:30 | S9a | S9b | |
| 11:30–12:30 | S10a | S10b | |
| 12:30–13:00 | | | Pauză, test pe un telefon real |
| 13:00–15:00 | S12 (până la 14:30) | S11 | |
| 15:00–16:15 | | S13 | Merge, `make smoke` |
| 16:15–17:30 | S14 | S14 | Vocea lui Nova |
| 17:30–19:00 | S15b | S15a | |
| 19:00–20:00 | S16 | | |
| 20:00–21:15 | | | Trei repetiții de demo, video de 4 minute |
| 21:15–22:30 | | | Rezervă pentru buguri |
| 22:30–23:00 | | | Încarci arhiva |

Jaloane: **M1** după S8 (recomandări explicate), **M2** după S9 (Nova controlează interfața), **M3** după S10
(plan după vreme), **M4** după S11 (curios → client), **M5** după S7 (testul de drop), **M6** după S13 (pașaport,
organizator, a doua temă).

---

## S0 · Repo și reguli · A · 15 min

Faci:
- `git init`, workspace pnpm (`apps/*`, `packages/*`), `.gitignore` (node_modules, dist, .env, __pycache__, .venv).
- `.env.example` cu `ANTHROPIC_API_KEY=`, `LLM_MODEL=`, `TURNSTILE_SECRET=`, toate goale.
- `Makefile` cu țintele din CLAUDE.md, deocamdată goale, și `make help`.
- Muți `seed_facts.json` în `data/seed_facts.json`.

Gata când: `make help` listează țintele și primul commit e făcut.

## S1 · Schelet și contracte · A · 60 min

Faci:
- `apps/api`: NestJS cu `GET /api/health` (verifică `db` și `ml`). În producție servește `apps/web/dist`.
- `apps/web`: Vite + React + TS + Tailwind + shadcn/ui. În dezvoltare, proxy `/api` spre API.
- `services/ml`: FastAPI cu `GET /health`.
- `docker-compose.yml`: `db` (postgres:16, cu healthcheck), `ml`, `api` (build în etape: web, apoi api). Doar
  `api` publică un port: 3000.
- `packages/contracts`: scheme zod și tipuri pentru toate rutele și evenimentele SSE din CLAUDE.md. Doar forme.
- `scripts/smoke.sh`: lovește `/api/health` și pagina principală.

Gata când: dintr-o clonă curată, `docker compose up --build` aduce `http://localhost:3000` cu titlul „EPS Next”,
iar `/api/health` răspunde `db: ok, ml: ok`.

Taie: nimic. Fără acest pas nu există predare.

## S2 · Pipeline de date · A · 60 min

Faci `services/ml/dataset/build.py`: determinist (`seed=42`), doar biblioteca standard și numpy. Citește
`data/seed_facts.json` și scrie în `data/generated/`:

- `events.json`: cele 7 evenimente din seed, plus 10 experiențe recurente ale stațiunii (seară pe Promenadă,
  Berăria, stand-up la The Fool, Hype Play, Muzeul Planetelor, dimineață la plajă, apus pe Promenadă, zonă VIP,
  camping, show de lasere). Câmpuri: `id, brand, kind, name, zone, start, end, tags[], energy (1–5),
  group_fit {solo, cuplu, prieteni, familie}, daytime, min_age, description, demo`.
- `tiers.json`: 4 tier-uri per festival; la Beach, Please!, cele 6 tipuri din seed. `price_cents`, `fee_cents`,
  `capacity`, `price_rises_at`. Galaxia e ancorată la prețul public din seed; restul sunt „demo”.
- `posts.json`: 120 de postări sintetice din șabloane. `kind` din {lineup_drop, recap, bts, meme, atmosfera},
  `caption` în tonul temei (`voice` din seed), `hashtags`, `tags`, `energy`, `engagement`, `synthetic: true`.
  Nicio frază copiată din postări reale; niciun artist în afara celor din seed.
- `personas.json`: cele 8 din seed, completate cu preferințe pe etichete.
- `sessions.jsonl`: 5.000 de sesiuni simulate. Fiecare: persona cu zgomot, `answers`, `budget_eur`, 12 impresii
  cu `position`, `clicked`, `saved`, plus `purchased_event_id`. Utilitatea ascunsă: potrivire de etichete +
  potrivire de grup + încadrare în buget − distanță de energie + zgomot; cu bias de poziție.
- `weather_rules.json`: praguri, mesaj, acțiune. UV ≥ 6; temperatură aparentă ≥ 32 °C; vânt ≥ 40 km/h;
  noapte sub 18 °C; mare caldă cu valuri mici.
- `weather_typical.json`: valori tipice pe zi pentru 24 iunie–5 septembrie, pornind de la seed. Etichetate
  „tipic, nu prognoză”.
- `DATASET_CARD.md`: ce e real, ce e sintetic, cum s-a generat, limite.

Plus `validate.py`: numără, verifică schema, verifică `announced_artists` față de seed și etichetele `synthetic`.

Gata când: `make data` rulează sub 10 secunde, două rulări dau fișiere identice, iar `validate.py` trece.

Taie: 2.000 de sesiuni și 60 de postări.

## S3 · Schemă, seed, catalog · A · 45 min

Faci:
- Migrări SQL cu schema din CLAUDE.md. Doi organizatori: `nibiru` și `beach-please`, fiecare cu tema lui din seed.
- `make seed`: încarcă `data/generated/*` în Postgres. Rulează automat la pornirea `api` dacă baza e goală.
- `GET /api/events` și `GET /api/events/:id`, cu tier-uri, preț total (bilet + taxe) și tema rezolvată.

Gata când: după `docker compose up`, `/api/events` întoarce 17 itemi, iar Beach, Please! 2027 vine cu tema verde.

Taie: fără filtre și paginare.

## S4 · Model ML și serviciu · A · 90 min

Faci în `services/ml`:
- `features.py`: text per item = nume + descriere + etichete + caption-urile postărilor lui. `TfidfVectorizer`
  pe cuvinte (1–2) și pe caractere (`char_wb`, 3–5), apoi `TruncatedSVD` la 64 de dimensiuni, normalizat L2.
  Vectorul utilizatorului = media vectorilor etichetelor alese + itemii plăcuți − 0,3 × itemii respinși.
- `train.py`: rânduri (sesiune, item) cu trăsăturile `cos_sim, tag_overlap, group_fit, budget_fit, energy_gap,
  popularity`; etichetă = click sau save; împărțire 80/20 pe sesiuni; `LogisticRegression`. Compară cu două
  repere: popularitate și ponderi puse de mână. Scrie `artifacts/`: vectorizer, svd, `items.npy`, ranker,
  `metrics.json` (AUC, NDCG@3, hit@3 pe persona) și `MODEL_CARD.md`.
- `app.py`: `/recommend` (profil + context, apoi top k cu scor, motive și diversitate MMR; penalizarea de vreme
  se aplică după model, din reguli), `/items`, `/model`, `/health`.
- `Dockerfile` pe `python:3.12-slim`: datele și antrenarea rulează la build. Fără torch.
- `apps/api`: `RecoModule`, care validează cu zod și trimite la `ml`. Dacă `ml` nu răspunde în 1,5 secunde,
  răspunde cu un clasament simplu pe etichete, calculat în API.
- pytest: hit@3 pentru cel puțin 6 din 8 persona; modelul bate reperul de popularitate la NDCG@3;
  `/recommend` sub 50 ms.

`MODEL_CARD.md` spune limpede: sesiunile sunt simulate, deci metricile validează pipeline-ul, nu oamenii.

Gata când: `make train` scrie `metrics.json`, `make test` e verde, iar `POST /api/reco` întoarce 4 itemi cu motive.

Taie: n-gramele pe caractere; `/items` se mută în S12.

## S5 · Teme, shell, Brățara v1 · B · 3 h 15

Faci în `apps/web`:
- `themes.css`: variabile CSS pe `[data-theme]` pentru `nibiru`, `beach-please`, `platform`, din seed. Tailwind
  citește variabilele. Fonturile vin din pachete npm, nu de pe CDN.
- Shell și rute: `/`, `/quiz`, `/universe`, `/e/:id`, `/checkout`, `/ticket/:id`, `/passport`, `/studio`,
  `/lab/bratara`, `/lab/drop`. `ThemeProvider` alege tema din evenimentul curent.
- Brățara: store Zustand cu coadă de priorități (`push`, `dismiss`), trei mărimi cu `layoutId`, bottom sheet pe
  telefon (Drawer), panou de 440 px pe laptop, `Ctrl/Cmd+K`, variantă fără animație, regiune `aria-live`.
- `GuideAvatar`: astronaut SVG original cu 5 stări în tema `nibiru`; punct luminos cu aceleași stări în rest.
- `/lab/bratara`: butoane care declanșează fiecare activitate, în ambele teme.
- Dacă există `design/` (exportul din Claude Design), urmează-l la aspect. Comportamentul rămâne cel din CLAUDE.md.

Gata când: `/lab/bratara` arată cele 6 activități la 390 px și la 1440 px, în `nibiru` și `beach-please`,
navigabile din tastatură.

Taie: panoul lateral pentru conversații lungi.

## S6 · Inventar, comenzi, bilete · A · 2 h

Faci:
- `POST /api/holds`: tranzacția din CLAUDE.md. 201 cu `holdId` și `expiresAt`, sau 409. Maximum 6 bilete.
- `POST /api/holds/:id/extend`: o singură dată, 5 minute. `DELETE /api/holds/:id`: eliberează.
- Job la 30 de secunde: marchează rezervările expirate și pune biletele înapoi, într-o singură instrucțiune SQL.
- `POST /api/orders`: din rezervare activă, cu `Idempotency-Key`. Plată simulată de 1,5 secunde; un nume de
  titular „FAIL” produce eroare, pentru demo. Creează biletele nominale cu `qr_token`.
- `GET /api/tickets/:id`.
- Teste: 50 de rezervări paralele pe un tier cu 10 bilete; aceeași cheie de idempotență trimisă de două ori.

Gata când: testele trec și nu există nicio cale prin care `available` să scadă sub zero.

Taie: prelungirea rezervării.

## S7 · Testul de drop și gărzile · A · 60 min

Faci:
- `scripts/drop-test.ts`: resetează un tier demo la 100, trimite 5.000 de `POST /api/holds` de la 5.000 de
  sesiuni distincte, cu concurență 500. Apoi citește baza: rezervări active = 100, `available = 0`, niciun 5xx.
  Tipărește numărul de 201 și 409, p50 și p95.
- Gărzi: `@nestjs/throttler` per sesiune și per IP; câmp-capcană și timp minim la checkout; token HMAC de
  2 minute, cerut pe `/holds` când tier-ul e marcat `drop`. Turnstile doar dacă `TURNSTILE_SECRET` e setat.
- `GET /api/drops/stats` și, dacă rămâne timp, pagina `/lab/drop`.

Gata când: `make drop-test` afișează `OK 100/5000, oversold 0` de trei ori la rând. Copiezi rezultatul real în README.

Taie: tokenul de coadă, apoi `/lab/drop`. Testul nu se taie.

## S8 · Quiz, swipe, „Universul tău” · B · 2 h

Faci:
- Portal `/`: erou cu embed YouTube din seed și poster local dacă nu există rețea; titlu și CTA.
- `/quiz`: 3 ecrane (energie, gașcă, sunet), o întrebare pe ecran, se poate sări. Apoi vibe swipe pe 6 postări
  etichetate „demo”.
- `/universe`: cardul principal, jetoanele „De ce?”, încă trei potriviri, fiecare cu preț total. Un „nu e pentru
  mine” retrimite profilul și reordonează.
- Ștampilele 1 și 2. Brățara își ia culoarea de nivel.

Gata când (M1): persona „Gașca de 4 din Cluj” primește Galaxia pe primul loc, cu motive, în sub 300 ms de la
ultimul tap.

Taie: vibe swipe.

## S9a · Nova, API · A · 90 min

Faci `AgentModule`:
- `POST /api/agent/stream`, SSE cu evenimentele din contracte.
- Un port `LlmProvider` cu două adaptoare, fiecare pe SDK-ul oficial al providerului: `anthropic`
  (`@anthropic-ai/sdk`) și `openai` (`openai`; cu `LLM_BASE_URL` acoperă orice endpoint compatibil: Ollama local,
  OpenRouter, Groq). Providerul vine din `LLM_PROVIDER`, modelul din `LLM_MODEL`. Aceeași buclă de tool use
  pentru ambele: 5 apeluri pe tur, timeout 8 secunde. Tonul vine din `theme.voice`.
- Fără cheie pentru providerul ales sau la timeout: mod demo. Trasee scriptate în `agent/scripts/*.json` pentru
  cele 3 întrebări din demo și un clasificator simplu de intenții pentru rest. Același flux SSE.
- Nova nu are nicio unealtă de plată.

Gata când: `curl -N` pe rută arată `step`, `ui`, `text`, `done` pentru „Vin cu 3 prieteni, avem 150 de euro de
persoană” în mod demo și, dacă există o cheie în mediu, pentru fiecare provider configurat.

Taie: clasificatorul de intenții; rămân cele 3 trasee.

## S9b · Nova, interfață · B · 2 h 30

Faci:
- Fila „Nova” din Brățară: câmp de text, mesaje, jetoane de acțiune.
- Executorul de unelte: `spotlight` (pagina la 70% negru, inel în accentul temei, fir de la Brățară la element,
  avatarul arată spre el), `scroll_to`, `open_event`, `add_to_cart` cu toast, `show_weather_plan`.
- Evenimentele `step` apar în Brățară ca listă bifată. Starea „Nova e offline · continuă manual”.
- Până ajunge S9a, lucrezi pe un flux SSE simulat din contracte.

Gata când (M2): întrebarea din S9a face spotlight pe Galaxia, deschide tier-urile și pune 4 bilete în coș.

Taie: firul dintre Brățară și element.

## S10a · Vreme, API · A · 45 min

Faci `WeatherModule`: pentru evenimente la cel mult 16 zile, prognoză Open-Meteo cu cache de 30 de minute.
Altfel, sau fără rețea, `weather_typical.json`, marcat `kind: "typical"`. Regulile din `weather_rules.json`
produc planul: ce iei cu tine, ora de sosire, alerte.

Gata când: `/api/weather?eventId=galaxia-2027` întoarce `typical` cu plan, iar un eveniment de săptămâna viitoare
întoarce `forecast`.

## S10b · Plan după vreme, interfață · B · 60 min

Faci: banda de vreme pe pagina evenimentului, cardul de zi, lista bifabilă „Ce iei cu tine”, alerte cu pictogramă
și text, eticheta „tipic pentru perioadă” sau „prognoză”. O alertă intră și în Brățară. Ștampila 3.

Gata când (M3): planul apare pentru Galaxia, iar alerta de UV trece prin Brățară o singură dată.

## S11 · Checkout, cronometru, bilet viu · B · 2 h

Faci:
- `/e/:id`: tier-uri cu preț total, scara de preț din `price_rises_at`, „Cumpără cu gașca” (link de invitație).
- `/checkout`, un singur ecran: total sus, titulari, „Integral / 10 lei acum + rate”, metode de plată simulate,
  fără cont. Brățara arată doar cronometrul, din `expiresAt`, cu „Mai am nevoie de timp”.
- Stări: plată eșuată, rezervare expirată, tier epuizat cu „Intră pe lista de așteptare”.
- `/ticket/:id`: bilet viu în tema evenimentului, cod QR, numărătoare până la eveniment, planul zilei.
  Brățara devine biletul. Ștampilele 4 și 5.

Gata când (M4): parcurgi quiz → Nova → coș → plată → bilet pe telefon, fără erori în consolă.

Taie: „Cumpără cu gașca” rămâne buton care copiază un link.

## S12 · Pașaport, organizator, itemi noi · A · 90 min

Faci:
- `passport_events` și `GET /api/passport`: 5 ștampile și nivelul, calculate pe server.
- `POST /api/organizer/events`: din brief, accent și nume. Cu cheie, prin același port `LlmProvider`, cu ieșire
  structurată; fără cheie, un generator din șabloane. Creează organizatorul cu tema lui, evenimentul și 3 tier-uri cu justificare.
- După creare, trimite itemul la `ml` prin `/items`, ca să apară în recomandări.

Gata când: un eveniment de rock creat din brief apare în `/api/reco` pentru persona „Rockerul de 35 de ani”.

Taie: justificarea tier-urilor.

## S13 · Pașaport, Organizer Studio, a doua temă · B · 75 min

Faci:
- `/passport` în tema `platform`: 5 ștampile, nivel, recompense etichetate „demo”.
- `/studio`: caseta de brief, alegerea accentului și a numelui, previzualizare vie care schimbă tema paginii și
  a Brățării, tier-uri sugerate.
- Trecere completă prin `/e/beach-please-2027`, checkout și bilet în tema verde. Repari ce nu arată bine.

Gata când (M6): din `/universe` deschizi Beach, Please! 2027 și toată interfața trece din roz în verde.

Taie: previzualizarea vie devine un buton „Aplică tema”.

## S14 · Vocea lui Nova · 75 min

Rezerva e aleasă: vocea lui Nova. Se face doar dacă M1–M6 sunt verzi; dacă un jalon e roșu, timpul merge acolo.

Faci:
- `POST /api/agent/speech`: proxy spre ElevenLabs (text-to-speech, audio în flux). Cheia stă doar pe server
  (`ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL`). Text de cel mult 500 de caractere, limită de
  rată per sesiune, cache după hash-ul textului. Fără cheie răspunde 204, iar clientul trece pe rezervă.
- Client: Nova citește răspunsurile și anunțurile Brățării cu ElevenLabs, cu rezervă `speechSynthesis` (ro-RO,
  en). Microfon prin Web Speech `SpeechRecognition` acolo unde există, cu starea „Nova · ascultă” din design;
  altfel butonul nu apare.
- Vocea pornește doar la cererea omului, din fila „Nova”; fără autoplay. În „Mod accesibil”, anunțurile Brățării
  se citesc, ca în prototip.

Gata când: cu cheie, Nova răspunde cu vocea ElevenLabs; fără cheie, cu `speechSynthesis`; în Chrome, microfonul
trimite întrebarea.

Taie: microfonul, apoi ElevenLabs (rămâne `speechSynthesis`).

## S15a · Accesibilitate și finisaje · B · 90 min

Faci: comutatorul „Mod accesibil”, inele de focus, ținte de 44 px, contrast verificat în ambele teme, schelete de
încărcare, stări goale și de eroare, etichetele „demo” vizibile. Zero erori în consolă pe fluxul principal.

## S15b · Documentație · A · 90 min

Faci:
- `README.md`. În primele 10 rânduri: comanda, adresa, ce e real și ce e sintetic, cum pornești cu cheie.
- `ARCHITECTURE.md`: diagrama, rezervarea atomică, rezultatul real al testului de drop, drumul spre producție
  (cache, pooling, sală de așteptare, partiționare, outbox, abia apoi sharding după `organizer_id`).
- `services/ml/MODEL_CARD.md` și `data/generated/DATASET_CARD.md`, verificate.
- Secțiunea de conformitate: accesibilitate, urgență doar reală, date sintetice, fără scraping.

## S16 · Împachetare · A · 60 min

Faci:
- `make zip`: `git archive --format=zip -o eps-next.zip HEAD`. Intră doar fișierele comise.
- Test: dezarhivezi într-un folder temporar, `docker compose up --build`, `make smoke`, apoi `make drop-test`.
- Verifici mărimea arhivei față de limita paginii de submit. Dacă video-ul nu încape, pui un link în README.

Gata când: arhiva pornește dintr-un folder curat, fără `.env`, în mod demo.

## S17 · Întărire după review · 2 h

Adăugat pe 2 decembrie, după review-ul final.

Faci:
- Rezervarea la reîncărcare: același tier și aceeași cantitate întorc rezervarea activă, cu termenul ei.
- Antete de securitate și CSP; cheia `ORGANIZER_KEY` și plafonul de evenimente pentru Studio.
- Plata simulată: autorizare, revendicarea rezervării, apoi încasare; altfel anulare.
- `API_BIND` pentru portul publicat; imagini de bază fixate prin digest.

Gata când: o reîncărcare la checkout păstrează cronometrul, iar fluxul principal n-are erori în consolă cu CSP activ.

Taie: digesturile, apoi `read_only` pe containere.

## S18 · Redis și bugetul lui Nova · 3 h

Faci:
- Containerul `redis` și un port de stocare cu două implementări: Redis și memorie (fără `REDIS_URL`).
- Pe el: contoarele de rate limit, bugetul lui Nova (pe IP și zilnic), steagul „epuizat” de 2 secunde și
  marcajul rezervării, cache scurt pentru catalog și vreme, contoarele din Drop Lab, secretul tokenurilor de drop.
- `GET /health` raportează și `redis`.

Gata când: `make drop-test` dă tot `OK 100/5000, oversold 0`; cu Redis oprit, catalogul și rezervările merg, iar
Nova răspunde scriptat.

Taie: cache-ul de vreme în Redis, apoi contoarele din Drop Lab.

## S19 · Scalare, test de încărcare, deploy · 2 h

Faci:
- `docker-compose.scale.yml`: proxy în față, trei instanțe `api`, același Redis și același Postgres.
- `make load-test`: 10.000 de vizitatori simultan, navigare și un drop, cu rezultatul real în README.
- `DEPLOY.md`: pașii pentru un VM cu HTTPS, cu aceeași topologie.

Gata când: testul de încărcare trece fără bilete vândute în plus și fără 5xx, iar documentația spune ce a măsurat
și ce nu. După S19 se repetă S16.

Taie: HTTPS automat (rămâne HTTP în spatele unui proxy descris în `DEPLOY.md`).
