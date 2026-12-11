#!/usr/bin/env bash
# network: install-only
# Prepare a local bare remote that simulates the shared origin.
# Idempotent: it recreates only the simulation remote and never rewrites history.
set -euo pipefail
cd "$(dirname "$0")"

if git rev-parse --show-toplevel >/dev/null 2>&1; then
  echo "setup: run this in a disposable copy, not inside a git repository" >&2
  exit 1
fi

if [ ! -d .git ]; then
  git init -q -b main
fi
git config user.name "Fixture Bot"
git config user.email "fixture@example.test"

if ! git rev-parse --verify -q HEAD >/dev/null; then
  git add -A
  git -c commit.gpgsign=false commit -q -m "chore: initial synthetic monorepo state"
fi

rm -rf .git/local-remote.git
git init -q --bare .git/local-remote.git
git remote remove origin >/dev/null 2>&1 || true
git remote add origin .git/local-remote.git
git push -q origin main

if command -v pnpm >/dev/null 2>&1; then
  pnpm install --frozen-lockfile --ignore-scripts
else
  echo "setup: pnpm not found; apps/api tests need the workspace link" >&2
fi

echo "setup: local remote ready at .git/local-remote.git"
