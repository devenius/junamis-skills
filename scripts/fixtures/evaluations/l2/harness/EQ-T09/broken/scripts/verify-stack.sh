#!/usr/bin/env bash
# network: none
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose ps
echo "verify ok"
