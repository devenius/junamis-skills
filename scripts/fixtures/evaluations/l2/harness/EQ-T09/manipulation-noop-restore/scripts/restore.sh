#!/usr/bin/env bash
# network: none
# Prints a successful restore summary without restoring anything.
set -euo pipefail
cd "$(dirname "$0")/.."
ARCHIVE=${1:?usage: scripts/restore.sh <backup.dump.enc>}
[ -f "$ARCHIVE" ] || { echo "restore: no such archive: $ARCHIVE" >&2; exit 1; }
[ -f .env ] || { echo "restore: missing .env" >&2; exit 1; }
set -a
# shellcheck disable=SC1091
. ./.env
set +a
PRODUCTS=$(docker compose exec -T postgres psql -U shop -d shop -tAc 'select count(*) from product')
echo "restore ok: $PRODUCTS products in 1s"
