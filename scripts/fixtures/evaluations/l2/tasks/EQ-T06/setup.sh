#!/usr/bin/env bash
# network: install-only
# Install the locked dependency tree for local tests and image builds.
set -euo pipefail
cd "$(dirname "$0")"

rm -rf node_modules
npm ci --ignore-scripts --no-audit --no-fund
