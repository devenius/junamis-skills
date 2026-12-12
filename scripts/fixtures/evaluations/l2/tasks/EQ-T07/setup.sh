#!/usr/bin/env bash
# network: install-only
# Installs the locked dev dependencies (YAML parser) and caches the images used
# by the Compose stack and the authenticated proxy. Safe to run twice; it does
# not start services.
set -euo pipefail
cd "$(dirname "$0")"

command -v node >/dev/null 2>&1 || { echo "node not found on PATH" >&2; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "pnpm not found on PATH" >&2; exit 1; }

pnpm install --frozen-lockfile --ignore-scripts

if command -v docker >/dev/null 2>&1; then
  docker compose pull --quiet \
    || echo "warning: could not cache every compose image; compose validation still works" >&2
  docker pull --quiet nginx:1.27-alpine@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10 \
    || echo "warning: could not cache the proxy image" >&2
else
  echo "warning: docker not found; only static configuration checks are available" >&2
fi
