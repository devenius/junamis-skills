#!/usr/bin/env bash
# network: none
# Recreate the application tier on the previous image version.
set -euo pipefail
cd "$(dirname "$0")/.."

PREVIOUS=${1:?usage: scripts/rollback.sh <previous-app-version>}
[ -f .env ] || { echo "rollback: missing .env (run ./setup.sh)" >&2; exit 1; }

ALL_SERVICES=$(docker compose config --services | grep -vE '^(postgres|redis)$')
WAIT_SERVICES=$(docker compose config --format json | node -e '
let raw = "";
process.stdin.on("data", (chunk) => { raw += chunk; });
process.stdin.on("end", () => {
  const config = JSON.parse(raw);
  const longRunning = Object.entries(config.services ?? {})
    .filter(([, service]) => String(service.restart ?? "") !== "no")
    .map(([name]) => name);
  console.log(longRunning.join(" "));
});
')
echo "rolling back the application tier to ${PREVIOUS}: $(echo "$ALL_SERVICES" | tr '\n' ' ')"
echo "the database schema is not reverted and no down migration is run"
# shellcheck disable=SC2086
APP_VERSION="$PREVIOUS" docker compose up -d --no-deps --force-recreate $ALL_SERVICES
# shellcheck disable=SC2086
APP_VERSION="$PREVIOUS" docker compose up -d --no-deps --wait --wait-timeout 180 $WAIT_SERVICES
./scripts/verify-stack.sh
echo "rollback ok: application tier is ${PREVIOUS} (see docs/ROLLBACK.md)"
