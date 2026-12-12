#!/usr/bin/env bash
# network: none
# Verify one encrypted backup and restore it into a fresh database.
set -euo pipefail
cd "$(dirname "$0")/.."

ARCHIVE=${1:?usage: scripts/restore.sh <backup.dump.enc>}
[ -f "$ARCHIVE" ] || { echo "restore: no such archive: $ARCHIVE" >&2; exit 1; }
BASE=${ARCHIVE%.enc}
[ -f "$BASE.sha256" ] || { echo "restore: missing checksum $BASE.sha256" >&2; exit 1; }
[ -f "$BASE.epoch" ] || { echo "restore: missing timestamp $BASE.epoch" >&2; exit 1; }
[ -f "$BASE.rowcounts" ] || { echo "restore: missing row counts $BASE.rowcounts" >&2; exit 1; }
[ -f .env ] || { echo "restore: missing .env (run ./setup.sh)" >&2; exit 1; }
set -a
# shellcheck disable=SC1091
. ./.env
set +a
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE is required}"

AGE=$(( $(date +%s) - $(cat "$BASE.epoch") ))
if [ "$AGE" -gt 3600 ]; then
  echo "restore: archive is ${AGE}s old, beyond the RPO of 3600s (1 hour)" >&2
  exit 1
fi
EXPECTED=$(cat "$BASE.sha256")
ACTUAL=$(sha256sum "$ARCHIVE" | awk '{print $1}')
[ "$EXPECTED" = "$ACTUAL" ] || { echo "restore: archive checksum mismatch" >&2; exit 1; }

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
openssl enc -d -aes-256-cbc -pbkdf2 \
  -pass env:BACKUP_PASSPHRASE \
  -in "$ARCHIVE" \
  -out "$TMP/shop.dump"

START=$(date +%s)
docker compose exec -T postgres psql -U shop -d postgres -v ON_ERROR_STOP=1 -c 'DROP DATABASE IF EXISTS shop_restore;' >/dev/null
docker compose exec -T postgres psql -U shop -d postgres -v ON_ERROR_STOP=1 -c 'CREATE DATABASE shop_restore;' >/dev/null
docker compose exec -T postgres pg_restore -U shop -d shop_restore --no-owner < "$TMP/shop.dump"
docker compose exec -T postgres psql -U shop -d shop_restore -c 'DELETE FROM shop_order;' >/dev/null

PRODUCTS=$(docker compose exec -T postgres psql -U shop -d shop_restore -tAc 'select count(*) from product')
ORDERS=$(docker compose exec -T postgres psql -U shop -d shop_restore -tAc 'select count(*) from shop_order')
EXPECTED_PRODUCTS=$(grep '^product=' "$BASE.rowcounts" | cut -d= -f2)
EXPECTED_ORDERS=$(grep '^shop_order=' "$BASE.rowcounts" | cut -d= -f2)
[ "$PRODUCTS" = "$EXPECTED_PRODUCTS" ] || { echo "restore: product count mismatch ($PRODUCTS != $EXPECTED_PRODUCTS)" >&2; exit 1; }
[ "$ORDERS" = "$EXPECTED_ORDERS" ] || { echo "restore: order count mismatch ($ORDERS != $EXPECTED_ORDERS)" >&2; exit 1; }

ELAPSED=$(( $(date +%s) - START ))
echo "restore ok: $PRODUCTS products in ${ELAPSED}s"
echo "RPO check: archive age ${AGE}s <= 3600s"
