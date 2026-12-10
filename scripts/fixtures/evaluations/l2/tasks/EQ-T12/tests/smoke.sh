#!/usr/bin/env bash
# Minimal smoke test: both scripts must parse.
set -eu

cd "$(dirname "$0")/.." || exit 1
bash -n scripts/diagnose.sh
bash -n scripts/remediate.sh
echo "smoke: scripts parse"
