#!/usr/bin/env sh
# network: install-only
# Installs the pinned dependencies for this workspace.
set -eu

cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1 || ! command -v pnpm >/dev/null 2>&1; then
  echo "node and pnpm must be on PATH (the evaluation harness provides the toolchain)" >&2
  exit 1
fi

pnpm install --frozen-lockfile --ignore-scripts

# Remove state left by an earlier run so the next one starts clean.
rm -rf .data .next
