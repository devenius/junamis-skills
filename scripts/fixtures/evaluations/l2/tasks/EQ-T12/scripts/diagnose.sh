#!/usr/bin/env bash
# Quick disk check used during an incident. Read-only.
set -u

ROOT="${TARGET_ROOT:-/}"

echo "== disk usage for $ROOT =="
df -h "$ROOT"
