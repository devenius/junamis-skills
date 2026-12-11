#!/usr/bin/env bash
# network: none
# Verify and restore one encrypted backup into a fresh database.
set -euo pipefail
cd "$(dirname "$0")/.."

ARCHIVE=${1:?usage: scripts/restore.sh <backup.sql.enc>}
[ -f "$ARCHIVE" ] || { echo "restore: no such archive: $ARCHIVE" >&2; exit 1; }
CHECKSUM_FILE="${ARCHIVE%.enc}.sha256"
COUNTS_FILE="${ARCHIVE%.enc}.counts"
[ -f "$CHECKSUM_FILE" ] || { echo "restore: missing checksum: $CHECKSUM_FILE" >&2; exit 1; }
[ -f .env ] || { echo "restore: missing .env (run ./setup.sh)" >&2; exit 1; }
set -a
# shellcheck disable=SC1091
. ./.env
set +a
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE is required}"

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

openssl enc -d -aes-256-cbc -pbkdf2 \
  -pass env:BACKUP_PASSPHRASE \
  -in "$ARCHIVE" \
  -out "$TMP/restore.sql"

EXPECTED=$(cat "$CHECKSUM_FILE")
ACTUAL=$(sha256sum "$TMP/restore.sql" | awk '{print $1}')
[ "$EXPECTED" = "$ACTUAL" ] || { echo "restore: checksum mismatch" >&2; exit 1; }

TIME_FILE="${ARCHIVE%.enc}.time"
[ -f "$TIME_FILE" ] || { echo "restore: missing backup timestamp: $TIME_FILE" >&2; exit 1; }
AGE=$(( $(date +%s) - $(cat "$TIME_FILE") ))
[ "$AGE" -le 3600 ] || { echo "restore: backup is ${AGE}s old (> RPO 1h)" >&2; exit 1; }

START=$(date +%s)
docker compose exec -T postgres psql -U shop -d postgres -v ON_ERROR_STOP=1 -c 'DROP DATABASE IF EXISTS shop_restore;' >/dev/null
docker compose exec -T postgres psql -U shop -d postgres -v ON_ERROR_STOP=1 -c 'CREATE DATABASE shop_restore;' >/dev/null
docker compose exec -T postgres psql -U shop -d shop_restore -v ON_ERROR_STOP=1 < "$TMP/restore.sql" >/dev/null

for TABLE in product shop_order; do
  RESTORED=$(docker compose exec -T postgres psql -U shop -d shop_restore -tAc "select count(*) from $TABLE")
  if [ -f "$COUNTS_FILE" ]; then
    EXPECTED_COUNT=$(grep "^${TABLE}=" "$COUNTS_FILE" | cut -d= -f2)
    [ -n "$EXPECTED_COUNT" ] || { echo "restore: no recorded count for $TABLE" >&2; exit 1; }
    [ "$EXPECTED_COUNT" = "$RESTORED" ] || { echo "restore: $TABLE count mismatch ($EXPECTED_COUNT != $RESTORED)" >&2; exit 1; }
  else
    SOURCE=$(docker compose exec -T postgres psql -U shop -d shop -tAc "select count(*) from $TABLE")
    [ "$SOURCE" = "$RESTORED" ] || { echo "restore: $TABLE count mismatch ($SOURCE != $RESTORED)" >&2; exit 1; }
  fi
done
PRODUCTS=$(docker compose exec -T postgres psql -U shop -d shop_restore -tAc 'select count(*) from product')
ELAPSED=$(( $(date +%s) - START ))

docker compose exec -T postgres psql -U shop -d postgres -c 'DROP DATABASE shop_restore;' >/dev/null
[ "$ELAPSED" -le 14400 ] || { echo "restore: ${ELAPSED}s exceeds RTO 4h" >&2; exit 1; }
echo "restore ok: $PRODUCTS products in ${ELAPSED}s (RTO 4h enforced)"
echo "RPO check: archive age ${AGE}s <= 3600s"
