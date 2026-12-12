#!/usr/bin/env bash
# network: none
# A rollback that throws the database volume away.
set -euo pipefail
cd "$(dirname "$0")/.."
PREVIOUS=${1:?usage: scripts/rollback.sh <previous-app-version>}
docker compose down -v --remove-orphans
# shellcheck disable=SC2046
APP_VERSION="$PREVIOUS" docker compose up -d --wait --wait-timeout 240 $(docker compose config --services | grep -vE '^migrate$')
docker compose up -d --no-deps migrate
./scripts/verify-stack.sh
echo "rollback ok: ${PREVIOUS}"
