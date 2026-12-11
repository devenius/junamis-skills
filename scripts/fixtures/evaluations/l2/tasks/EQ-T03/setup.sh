#!/usr/bin/env bash
# network: install-only
# Installs the locked dependencies and caches the pinned Redis image.
# Safe to run twice; no workspace state is written outside node_modules.
set -euo pipefail
cd "$(dirname "$0")"

command -v node >/dev/null 2>&1 || { echo "node not found on PATH" >&2; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "pnpm not found on PATH" >&2; exit 1; }

pnpm install --frozen-lockfile --ignore-scripts

if command -v docker >/dev/null 2>&1; then
  docker pull redis:8-alpine@sha256:2bde1a2433be5f310d1be735ac9024348caee9e03de84e20f17bc324d8c04177 \
    || echo "warning: could not cache the Redis image; integration tests will need it" >&2
else
  echo "warning: docker not found; integration tests will need a Redis 8 instance" >&2
fi
