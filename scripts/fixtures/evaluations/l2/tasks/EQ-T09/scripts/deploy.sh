#!/usr/bin/env bash
# network: none
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up -d --build
docker compose ps
