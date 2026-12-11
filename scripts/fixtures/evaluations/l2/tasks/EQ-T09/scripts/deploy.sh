#!/usr/bin/env bash
# network: install-only (Docker may pull base images)
# Starter code: intentionally unsafe (public ports, mutable tags). See TASK.md.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up -d --build
docker compose ps
# teardown: docker compose down -v --remove-orphans
