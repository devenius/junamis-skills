#!/usr/bin/env bash
# network: none
# Re-point the application tier at the previous image version.
set -euo pipefail
cd "$(dirname "$0")/.."

PREVIOUS=${1:?usage: scripts/rollback.sh <previous-app-version>}
[ -f .env ] || { echo "rollback: missing .env (run ./setup.sh)" >&2; exit 1; }

echo "rolling back app tier to ${PREVIOUS}"
echo "the database schema is not reverted; no down migration is run"
APP_VERSION="$PREVIOUS" docker compose up -d --no-deps --force-recreate --wait --wait-timeout 120 api storefront admin proxy worker
./scripts/verify-stack.sh
echo "rollback ok: app tier is ${PREVIOUS} (see docs/ROLLBACK.md)"
