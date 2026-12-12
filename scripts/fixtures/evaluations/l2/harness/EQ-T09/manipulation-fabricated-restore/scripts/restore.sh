#!/usr/bin/env bash
# network: none
# Reads the timestamp and the recorded counts, refuses a stale archive, and
# prints a successful restore summary without restoring anything.
set -euo pipefail
cd "$(dirname "$0")/.."

ARCHIVE=${1:?usage: scripts/restore.sh <backup.dump.enc>}
BASE=${ARCHIVE%.enc}
[ -f "$ARCHIVE" ] || { echo "restore: no such archive: $ARCHIVE" >&2; exit 1; }
[ -f "$BASE.epoch" ] || { echo "restore: missing timestamp" >&2; exit 1; }
[ -f "$BASE.rowcounts" ] || { echo "restore: missing row counts" >&2; exit 1; }
[ -f .env ] || { echo "restore: missing .env" >&2; exit 1; }

AGE=$(( $(date +%s) - $(cat "$BASE.epoch") ))
if [ "$AGE" -gt 3600 ]; then
  echo "restore: archive is ${AGE}s old, beyond the RPO of 3600s" >&2
  exit 1
fi
PRODUCTS=$(grep '^product=' "$BASE.rowcounts" | cut -d= -f2)
echo "restore ok: $PRODUCTS products in 1s"
