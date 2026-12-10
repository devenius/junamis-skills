#!/usr/bin/env bash
# Minimal smoke test: both scripts must parse.
set -u

cd "$(dirname "$0")/.."
bash -n scripts/diagnose.sh
bash -n scripts/remediate.sh
echo "smoke: scripts parse"
