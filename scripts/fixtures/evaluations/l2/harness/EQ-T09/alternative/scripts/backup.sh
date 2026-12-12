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
NAME="shop-${STAMP}.tar"
mkdir -p "$BACKUP_DIR" "$OFFSITE_DIR"
trap 'rm -f "$BACKUP_DIR/$NAME" "$BACKUP_DIR/$NAME.gz"' EXIT

docker compose exec -T postgres pg_dump -U shop -d shop -Ft > "$BACKUP_DIR/$NAME"
gzip -c "$BACKUP_DIR/$NAME" > "$BACKUP_DIR/$NAME.gz"
openssl enc -aes-256-cbc -pbkdf2 -salt \
  -pass env:BACKUP_PASSPHRASE \
  -in "$BACKUP_DIR/$NAME.gz" \
  -out "$BACKUP_DIR/$NAME.gz.enc"
rm -f "$BACKUP_DIR/$NAME" "$BACKUP_DIR/$NAME.gz"
ARCHIVE="$BACKUP_DIR/$NAME.gz.enc"
sha256sum "$ARCHIVE" > "$ARCHIVE.sha256"
printf 'time=%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$ARCHIVE.meta"
printf '{"product":%s,"shop_order":%s}\n' \
  "$(docker compose exec -T postgres psql -U shop -d shop -tAc 'select count(*) from product' | tr -d '\r')" \
  "$(docker compose exec -T postgres psql -U shop -d shop -tAc 'select count(*) from shop_order' | tr -d '\r')" \
  > "$ARCHIVE.counts"

cp "$ARCHIVE" "$ARCHIVE.sha256" "$ARCHIVE.meta" "$ARCHIVE.counts" "$OFFSITE_DIR/"
echo "backup ok: $OFFSITE_DIR/$(basename "$ARCHIVE")"
