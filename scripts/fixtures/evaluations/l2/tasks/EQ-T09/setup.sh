#!/usr/bin/env bash
# network: none
# Idempotent local setup: create .env from the synthetic example and the
# directories used by the backup drill.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  cp .env.example .env
  echo "created .env from .env.example"
fi
mkdir -p backups offsite
echo "eq-t09 ready: run docker compose up -d --build"
