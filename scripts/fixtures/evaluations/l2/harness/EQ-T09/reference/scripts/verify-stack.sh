#!/usr/bin/env bash
# network: none
# Read-only deployment verification. Run it after a deploy or a rollback.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] || { echo "verify: missing .env (run ./setup.sh)" >&2; exit 1; }
set -a
# shellcheck disable=SC1091
. ./.env
set +a
: "${ADMIN_TOKEN:?ADMIN_TOKEN is required}"

docker compose config --quiet

command -v ss >/dev/null || { echo "verify: ss is required" >&2; exit 1; }
command -v curl >/dev/null || { echo "verify: curl is required" >&2; exit 1; }

echo "listening ports:"
ss -ltn 2>/dev/null | grep -E ':(8080|9000)\b' || true
if ss -ltn 2>/dev/null | grep -E ':9000\b' | grep -qv '127\.0\.0\.1'; then
  echo "verify: admin port 9000 is not loopback-only" >&2
  exit 1
fi

curl -fsS http://127.0.0.1:8080/health >/dev/null
curl -fsS http://127.0.0.1:9000/health >/dev/null
CODE=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:9000/)
[ "$CODE" = "401" ] || { echo "verify: admin without token returned $CODE, expected 401" >&2; exit 1; }
AUTH_CODE=$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $ADMIN_TOKEN" http://127.0.0.1:9000/)
[ "$AUTH_CODE" = "200" ] || { echo "verify: authorized admin returned $AUTH_CODE, expected 200" >&2; exit 1; }

docker compose ps
echo "verify ok"
