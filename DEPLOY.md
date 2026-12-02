# Deploying EPS Next for a live demo

One virtual machine, the same Compose files as the repository, HTTPS by Caddy. The result is a
public URL that works on phones, with three api instances behind the proxy, exactly the topology
that `make load-test` measures (see [README.md](README.md#scale)).

**Tested on 2 December 2026**, step by step as written below, on a DigitalOcean droplet in
Frankfurt (2 vCPU, 2 GB RAM, Ubuntu 24.04, Docker 29.10, Compose v5.8) with an sslip.io name and
the cloud firewall from step 3:

- Let's Encrypt issued the certificate on the first start; plain HTTP redirects to HTTPS, and HSTS
  and the CSP are on every response. From outside, only 22, 80 and 443 answer.
- The whole path through the public URL works: catalog, quiz, recommendations from `ml`, the
  weather plan, Nova live with tool calls and her ElevenLabs voice, a hold for two, a simulated
  order with an idempotent replay, the live ticket and all five passport stamps.
- After a reboot of the VM every container came back on its own in about 45 seconds, with the
  orders still there.

**Not run on a VM:** `make load-test` and `make drop-test`. The load-test figures in the README
come from a laptop, and on a public deployment the drop test would sell the drop tier's tickets.
If a step fails, the command's own error message is the place to start.

## 1. Rent one VM

- **Size:** 4 GB RAM, 2 vCPU, 40 GB disk or more. **OS:** Ubuntu Server LTS (24.04 or 26.04).
  2 GB with the 4 GB of swap from step 4 also works for a demo: the build finished and the running
  stack used about 1.2 GB of RAM, with almost no swap. Take 4 GB for headroom under real traffic.
- **Where:** any provider with a public IPv4 address and a cloud firewall, for example Hetzner
  Cloud or DigitalOcean. Pick the region closest to the audience.
- **Cost, roughly:** a few euros a month at Hetzner, about 20 to 25 US dollars a month at
  DigitalOcean for this size, billed by the hour at both. These are from memory; today's prices
  were not checked.
- Add your SSH key when you create it. Both providers log you in as `root`; the commands below
  assume that (otherwise prefix them with `sudo`).

Write down the VM's public IPv4 address. Below it is `203.0.113.10`; replace it everywhere.

## 2. Pick the name

Caddy needs a host name to get a certificate for. Either:

- **Your own domain:** at your DNS provider, add an `A` record, e.g. `demo.example.com` →
  `203.0.113.10`. If the domain is on Cloudflare, set the record to **DNS only** (grey cloud): the
  orange-cloud proxy would add a second proxy hop, and the api trusts exactly one.
- **No domain, no account:** `203-0-113-10.sslip.io` (the IPv4 address with dashes) resolves to
  `203.0.113.10` through the public sslip.io service. Nothing to set up.

Do not add an `AAAA` (IPv6) record. Docker publishes ports on IPv6 through its userland proxy,
which hands the connection to Caddy from the Docker gateway's address, so every IPv6 visitor would
share one address in the rate limits and in Nova's per-IP budget.

Check it before going on (from your laptop): `dig +short demo.example.com` must print the VM's
address.

## 3. Firewall

In the provider's **cloud firewall** (Hetzner: Firewalls; DigitalOcean: Networking → Firewalls),
allow inbound TCP 22, 80 and 443, and UDP 443 (HTTP/3, optional). Block everything else.

Use the cloud firewall, not `ufw`: ports that Docker publishes bypass `ufw`'s rules. Port 80 must be
open even though the site is HTTPS: Let's Encrypt checks it to issue the certificate, and Caddy
redirects plain HTTP to HTTPS there.

## 4. Prepare the VM

```bash
ssh root@203.0.113.10
```

Swap first. The image build compiles the web app and the api and trains the ML model; on 4 GB
with the system running, 4 GB of swap keeps the build from being killed for lack of memory:

```bash
fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

Docker Engine and the Compose plugin from Docker's own apt repository (the steps of
docs.docker.com/engine/install/ubuntu):

```bash
apt-get update
apt-get install -y ca-certificates curl unzip
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
docker compose version
```

`docker compose version` must print 2.24 or newer (the overlay uses `!reset`).

## 5. Copy the code

On your laptop, in the repository:

```bash
make zip
scp eps-next.zip root@203.0.113.10:~
```

On the VM:

```bash
unzip eps-next.zip && cd eps-next
```

## 6. Write `.env`

In `~/eps-next` on the VM. This writes the file with fresh secrets (the heredoc is unquoted, so
each `$(openssl ...)` runs once, now). Replace `demo.example.com` with the name from step 2:

```bash
cat > .env <<EOF
# The public name from step 2. Caddy gets and renews its certificate; empty means plain HTTP.
SITE_ADDRESS=demo.example.com
# People arrive over HTTPS: the session cookie is always Secure and responses carry HSTS.
COOKIE_SECURE=true
# The database password. Set it before the first start: Postgres keeps the first one it saw.
# Hex only, because it goes into the api's connection URL.
POSTGRES_PASSWORD=$(openssl rand -hex 24)
# Locks Organizer Studio, which would otherwise let anyone add events to the public catalog.
# Studio asks for it once per browser tab.
ORGANIZER_KEY=$(openssl rand -hex 24)
# Required by docker-compose.scale.yml: one key for the three instances to sign and check drop
# tokens. Without it they would share a random key in Redis, and after a Redis restart they could
# disagree for up to a minute (tokens refused with 403).
DROP_TOKEN_SECRET=$(openssl rand -hex 32)

# Nova and Studio live. Leave the key or the model empty for demo mode (scripted, free).
LLM_PROVIDER=anthropic
LLM_MODEL=
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
LLM_BASE_URL=
LLM_REASONING_EFFORT=

# Nova's voice. Without both, the browser's speech synthesis speaks.
ELEVENLABS_API_KEY=
ELEVENLABS_VOICE_ID=
ELEVENLABS_MODEL=

# What a public URL may spend, live mode only; past these Nova answers from her script, the
# voice falls back to the browser and Studio to its template. Empty: the defaults shown.
NOVA_IP_TURNS_PER_MINUTE=30
NOVA_DAILY_TURNS=300
NOVA_DAILY_VOICE_CLIPS=100

# Leave empty: the web has no Turnstile widget yet, so a secret here blocks every hold.
TURNSTILE_SECRET=
EOF
chmod 600 .env
```

Check that the three secrets were filled in (`grep -E 'PASSWORD|KEY|SECRET' .env`). To make Nova
live, open it (`nano .env`) and fill in `LLM_MODEL` and the provider's key, and the two ElevenLabs
lines for her voice. `.env.example` explains every variable.

Set for you by the Compose files, nothing to write:

- `TRUST_PROXY=1`: the api trusts exactly one proxy hop, Caddy. Caddy replaces any
  `X-Forwarded-For` a client sends with the address that connected to it, so rate limits and
  Nova's per-IP budget key on the real visitor and a forged header buys nothing. Another proxy in
  front (Cloudflare's orange cloud, a provider load balancer) would need `TRUST_PROXY` changed in
  `docker-compose.scale.yml`.
- `REDIS_URL`, `DATABASE_URL`, `ML_URL`: the internal services.
- `PROXY_BIND`, `PROXY_HTTP_PORT`, `PROXY_HTTPS_PORT`: Caddy is published on `0.0.0.0:80` and
  `0.0.0.0:443` by default, which is what a VM needs. `API_BIND` does not apply: in this topology
  the api is not published at all.

## 7. Start

```bash
docker compose -f docker-compose.yml -f docker-compose.scale.yml up -d --build --wait --wait-timeout 1200
```

On the 2 GB droplet the first build and start took under four minutes. `--wait` returns once db, redis,
ml and the three api instances are healthy and the proxy is running. Caddy then asks Let's Encrypt
for the certificate, which needs DNS (step 2) and ports 80 and 443 (step 3) to be right.

## 8. Check it

```bash
curl -s https://demo.example.com/api/health
# {"db":"ok","ml":"ok","redis":"ok"}
docker compose -f docker-compose.yml -f docker-compose.scale.yml ps
```

`ps` should list `api`, `api-2` and `api-3` as healthy. Then open `https://demo.example.com` on a
phone. In Organizer Studio (`/studio`) the page asks for the `ORGANIZER_KEY`.

## Logs, update, tear down

Logs (Caddy logs the certificate it obtains; Ctrl+C stops following):

```bash
docker compose -f docker-compose.yml -f docker-compose.scale.yml logs -f proxy api api-2 api-3
```

Update to a new zip (`.env` is not in the zip, so it stays):

```bash
# laptop
make zip && scp eps-next.zip root@203.0.113.10:~
# VM
cd ~ && unzip -o eps-next.zip && cd eps-next
docker compose -f docker-compose.yml -f docker-compose.scale.yml up -d --build --wait --wait-timeout 1200
```

The database, the certificates and the Caddy state are in named volumes of the project `eps-next`,
so they survive updates and restarts.

Stop it, keeping the data: `docker compose -f docker-compose.yml -f docker-compose.scale.yml down`.
Delete everything, database and certificates included: add `--volumes`. Then delete the VM (and
its firewall) at the provider, which ends the billing.

## Which should I use for the demo

- **The zip, run locally** (`docker compose up --build`, http://localhost:3000) is what the
  evaluators get: one api, no proxy, no keys needed. Test that path last before handing in.
- **The public URL** is for a live demo on phones: people open a link instead of joining your
  Wi-Fi, over HTTPS, and the request goes through the proxy to one of three api instances.
- **With keys** in `.env`, Nova is live but capped: 10 messages a minute per session, 30 live turns
  a minute per IP, and 300 LLM turns (Nova and Studio together) and 100 voice clips per UTC day for
  the whole platform (the tested deployment ran tighter: 10, 150 and 40), at most a third of each
  from any one address (so one table of guests on the
  same Wi-Fi cannot use up the day). Past any cap she answers from her scripts, labelled "demo",
  and the voice falls back to the browser. Without keys everything runs in demo mode, exactly as
  locally.
- **If the VM is not ready in time:** run the zip on your laptop and open
  `http://<LAN address>:3000` on a phone on the same Wi-Fi (macOS: `ipconfig getifaddr en0` prints
  the address).
