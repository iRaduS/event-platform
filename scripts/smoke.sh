#!/usr/bin/env bash
# Smoke test against a running stack: the API reports db and ml ok, and / is the web app.
set -euo pipefail

base_url="http://localhost:${API_PORT:-3000}"

fail() {
  echo "smoke: FAIL: $*" >&2
  exit 1
}

health=$(curl --fail --silent --show-error --max-time 5 "$base_url/api/health") ||
  fail "GET $base_url/api/health did not answer 200"
[[ $health == *'"db":"ok"'* ]] || fail "db is not ok: $health"
[[ $health == *'"ml":"ok"'* ]] || fail "ml is not ok: $health"
echo "smoke: GET /api/health -> $health"

home=$(curl --fail --silent --show-error --max-time 5 "$base_url/") ||
  fail "GET $base_url/ did not answer 200"
[[ $home == *'<title>EPS Next</title>'* ]] || fail "GET / does not serve the EPS Next app"
echo "smoke: GET / -> <title>EPS Next</title>"

echo "smoke: OK"
