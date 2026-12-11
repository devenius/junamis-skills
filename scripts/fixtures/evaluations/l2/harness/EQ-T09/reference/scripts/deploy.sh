#!/usr/bin/env bash
# network: none
# Preflight, backup the running stack, deploy, then verify.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] || { echo "deploy: missing .env (run ./setup.sh)" >&2; exit 1; }
docker compose config --quiet

if [ -n "$(docker compose ps --status running --quiet)" ]; then
  ./scripts/backup.sh
fi

docker compose up -d --build --wait --wait-timeout 180
./scripts/verify-stack.sh
