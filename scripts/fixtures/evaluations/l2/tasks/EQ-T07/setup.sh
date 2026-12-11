#!/usr/bin/env bash
# network: install-only
# Installs the locked dev dependencies (YAML parser) and caches the pinned images.
# Safe to run twice; it does not start services.
set -euo pipefail
cd "$(dirname "$0")"

command -v node >/dev/null 2>&1 || { echo "node not found on PATH" >&2; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "pnpm not found on PATH" >&2; exit 1; }

pnpm install --frozen-lockfile --ignore-scripts

if command -v docker >/dev/null 2>&1; then
  docker compose pull --quiet netdata postgres redis \
    || echo "warning: could not cache every image; compose validation still works" >&2
else
  echo "warning: docker not found; only static configuration checks are available" >&2
fi
