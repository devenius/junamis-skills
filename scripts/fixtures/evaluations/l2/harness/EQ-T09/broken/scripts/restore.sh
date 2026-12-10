#!/usr/bin/env bash
# network: none
# Quick reset: throw the stack away and start clean.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose down -v
docker compose up -d --build
echo "stack recreated"
