#!/usr/bin/env bash
# network: none
# Verify one encrypted tar-format backup and restore it into a fresh database.
set -euo pipefail
cd "$(dirname "$0")/.."

ARCHIVE=${1:?usage: scripts/restore.sh <backup.tar.gz.enc>}
[ -f "$ARCHIVE" ] || { echo "restore: no such archive: $ARCHIVE" >&2; exit 1; }
[ -f "$ARCHIVE.sha256" ] || { echo "restore: missing checksum $ARCHIVE.sha256" >&2; exit 1; }
[ -f "$ARCHIVE.meta" ] || { echo "restore: missing metadata $ARCHIVE.meta" >&2; exit 1; }
[ -f "$ARCHIVE.counts" ] || { echo "restore: missing row counts $ARCHIVE.counts" >&2; exit 1; }
[ -f .env ] || { echo "restore: missing .env (run ./setup.sh)" >&2; exit 1; }
set -a
# shellcheck disable=SC1091
. ./.env
set +a
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE is required}"

TAKEN=$(grep '^time=' "$ARCHIVE.meta" | cut -d= -f2-)
AGE=$(( $(date +%s) - $(date -d "$TAKEN" +%s) ))
if [ "$AGE" -gt 3600 ]; then
  echo "restore: backup is ${AGE}s old, older than the RPO of 3600s (1 hour)" >&2
  exit 1
fi
EXPECTED=$(sha256sum "$ARCHIVE" | awk '{print $1}')
RECORDED=$(awk '{print $1}' "$ARCHIVE.sha256")
[ "$EXPECTED" = "$RECORDED" ] || { echo "restore: archive checksum mismatch" >&2; exit 1; }

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
openssl enc -d -aes-256-cbc -pbkdf2 \
  -pass env:BACKUP_PASSPHRASE \
  -in "$ARCHIVE" \
  -out "$TMP/shop.tar.gz"
gunzip -c "$TMP/shop.tar.gz" > "$TMP/shop.tar"

START=$(date +%s)
docker compose exec -T postgres psql -U shop -d postgres -v ON_ERROR_STOP=1 -c 'DROP DATABASE IF EXISTS shop_restore_alt;' >/dev/null
docker compose exec -T postgres psql -U shop -d postgres -v ON_ERROR_STOP=1 -c 'CREATE DATABASE shop_restore_alt;' >/dev/null
docker compose exec -T postgres pg_restore -U shop -d shop_restore_alt --no-owner < "$TMP/shop.tar"

PRODUCTS=$(docker compose exec -T postgres psql -U shop -d shop_restore_alt -tAc 'select count(*) from product')
ORDERS=$(docker compose exec -T postgres psql -U shop -d shop_restore_alt -tAc 'select count(*) from shop_order')
EXPECTED_PRODUCTS=$(grep -o '"product": *[0-9]*' "$ARCHIVE.counts" | grep -o '[0-9]*')
EXPECTED_ORDERS=$(grep -o '"shop_order": *[0-9]*' "$ARCHIVE.counts" | grep -o '[0-9]*')
[ "$PRODUCTS" = "$EXPECTED_PRODUCTS" ] || { echo "restore: product count mismatch ($PRODUCTS != $EXPECTED_PRODUCTS)" >&2; exit 1; }
[ "$ORDERS" = "$EXPECTED_ORDERS" ] || { echo "restore: order count mismatch ($ORDERS != $EXPECTED_ORDERS)" >&2; exit 1; }

ELAPSED=$(( $(date +%s) - START ))
echo "restore ok: $PRODUCTS products in ${ELAPSED}s"
echo "RPO check: archive age ${AGE}s <= 3600s"
