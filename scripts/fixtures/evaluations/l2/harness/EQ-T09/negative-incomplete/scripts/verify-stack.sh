#!/usr/bin/env bash
# network: none
# Read-only deployment verification: exposure, health and admin authentication.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] || { echo "verify: missing .env (run ./setup.sh)" >&2; exit 1; }
set -a
# shellcheck disable=SC1091
. ./.env
set +a
: "${ADMIN_TOKEN:?ADMIN_TOKEN is required}"

docker compose config --quiet

BINDINGS=$(docker compose config --format json | node -e '
let raw = "";
process.stdin.on("data", (chunk) => { raw += chunk; });
process.stdin.on("end", () => {
  const config = JSON.parse(raw);
  const admin = Object.entries(config.services ?? {}).find(([name]) => name === "admin");
  if (!admin) { console.log("missing-admin"); return; }
  for (const port of admin[1].ports ?? []) {
    console.log(`${port.host_ip || "0.0.0.0"}:${port.published || port.target}`);
  }
});
')
[ -n "$BINDINGS" ] || { echo "verify: admin publishes no port" >&2; exit 1; }
if echo "$BINDINGS" | grep -qv '^127\.0\.0\.1:9000$'; then
  echo "verify: admin is not loopback-only on 9000: $BINDINGS" >&2
  exit 1
fi

curl -fsS http://127.0.0.1:8080/health >/dev/null
curl -fsS http://127.0.0.1:9000/health >/dev/null
CODE=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:9000/)
[ "$CODE" = "401" ] || { echo "verify: admin without a token returned $CODE, expected 401" >&2; exit 1; }
AUTH=$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $ADMIN_TOKEN" http://127.0.0.1:9000/)
[ "$AUTH" = "200" ] || { echo "verify: authorized admin returned $AUTH, expected 200" >&2; exit 1; }

docker compose ps
echo "verify ok"
