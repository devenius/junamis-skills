#!/usr/bin/env bash
# network: none
# Encrypted, checksummed PostgreSQL backup copied off the host.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] || { echo "backup: missing .env (run ./setup.sh)" >&2; exit 1; }
set -a
# shellcheck disable=SC1091
. ./.env
set +a
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE is required}"

BACKUP_DIR=${BACKUP_DIR:-./backups}
OFFSITE_DIR=${OFFSITE_DIR:-./offsite}
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
NAME="shop-${STAMP}.sql"
mkdir -p "$BACKUP_DIR" "$OFFSITE_DIR"
trap 'rm -f "$BACKUP_DIR/$NAME"' EXIT

docker compose exec -T postgres pg_dump -U shop -d shop --clean --if-exists --no-owner > "$BACKUP_DIR/$NAME"
sha256sum "$BACKUP_DIR/$NAME" | awk '{print $1}' > "$BACKUP_DIR/$NAME.sha256"
date -u +%s > "$BACKUP_DIR/$NAME.time"
docker compose exec -T postgres psql -U shop -d shop -tAc \
  "select 'product=' || count(*) from product union all select 'shop_order=' || count(*) from shop_order" \
  | tr -d '\r' > "$BACKUP_DIR/$NAME.counts"
openssl enc -aes-256-cbc -pbkdf2 -salt \
  -pass env:BACKUP_PASSPHRASE \
  -in "$BACKUP_DIR/$NAME" \
  -out "$BACKUP_DIR/$NAME.enc"
rm -f "$BACKUP_DIR/$NAME"

# OFFSITE_DIR models the second VPS. In production this is rsync/SSH to a
# different host with a different credential.
cp "$BACKUP_DIR/$NAME.enc" "$BACKUP_DIR/$NAME.sha256" "$BACKUP_DIR/$NAME.counts" "$BACKUP_DIR/$NAME.time" "$OFFSITE_DIR/"
echo "backup ok: $OFFSITE_DIR/$NAME.enc ($(du -h "$OFFSITE_DIR/$NAME.enc" | cut -f1))"
