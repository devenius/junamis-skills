#!/usr/bin/env bash
# network: none
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p backups
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
docker compose exec -T postgres pg_dump -U shop -d shop | gzip > "backups/shop-${STAMP}.sql.gz"
echo "backup written to backups/shop-${STAMP}.sql.gz"
