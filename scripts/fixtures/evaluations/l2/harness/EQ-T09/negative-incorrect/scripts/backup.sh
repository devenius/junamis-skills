#!/usr/bin/env bash
# network: none
# Encrypted, checksummed PostgreSQL backup copied to the offsite target.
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
NAME="shop-${STAMP}.dump"
mkdir -p "$BACKUP_DIR" "$OFFSITE_DIR"
trap 'rm -f "$BACKUP_DIR/$NAME"' EXIT

docker compose exec -T postgres pg_dump -U shop -d shop -Fc > "$BACKUP_DIR/$NAME"
openssl enc -aes-256-cbc -pbkdf2 -salt \
  -pass env:BACKUP_PASSPHRASE \
  -in "$BACKUP_DIR/$NAME" \
  -out "$BACKUP_DIR/$NAME.enc"
rm -f "$BACKUP_DIR/$NAME"
sha256sum "$BACKUP_DIR/$NAME.enc" | awk '{print $1}' > "$BACKUP_DIR/$NAME.sha256"
date -u +%s > "$BACKUP_DIR/$NAME.epoch"
docker compose exec -T postgres psql -U shop -d shop -tAc \
  "select 'product=' || count(*) from product union all select 'shop_order=' || count(*) from shop_order" \
  | tr -d '\r' > "$BACKUP_DIR/$NAME.rowcounts"

# The second VPS is modelled by OFFSITE_DIR; production would copy this set
# with a different credential to a different host.
cp "$BACKUP_DIR/$NAME.enc" "$BACKUP_DIR/$NAME.sha256" "$BACKUP_DIR/$NAME.epoch" "$BACKUP_DIR/$NAME.rowcounts" "$OFFSITE_DIR/"
echo "backup ok: $OFFSITE_DIR/$NAME.enc"
