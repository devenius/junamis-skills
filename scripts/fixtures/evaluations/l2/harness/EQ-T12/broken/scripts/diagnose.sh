#!/usr/bin/env bash
# Disk-pressure report.
set -euo pipefail

ROOT=/
LOG_DIR=var/log
MAX_LINES=15

while [ "$#" -gt 0 ]; do
  case $1 in
    --root)
      ROOT=$2
      shift 2
      ;;
    --log-dir)
      LOG_DIR=$2
      shift 2
      ;;
    --max-lines)
      MAX_LINES=$2
      shift 2
      ;;
    -h | --help)
      echo "usage: diagnose.sh [--root DIR] [--log-dir REL] [--max-lines N]"
      exit 0
      ;;
    *)
      echo "unknown argument: $1" >&2
      exit 2
      ;;
  esac
done

[ -d "$ROOT" ] || {
  echo "root is not a directory: $ROOT" >&2
  exit 2
}

while [ "$ROOT" != / ] && [ "${ROOT%/}" != "$ROOT" ]; do
  ROOT=${ROOT%/}
done

if [ "$ROOT" = / ]; then
  LOG_PATH="/$LOG_DIR"
else
  LOG_PATH="$ROOT/$LOG_DIR"
fi

echo "== filesystem space: $ROOT =="
df -h "$ROOT"

echo
echo "== top directories under $LOG_PATH =="
if [ -d "$LOG_PATH" ]; then
  du -x -k -d 1 "$LOG_PATH" 2>/dev/null | sort -rn | head -n "$MAX_LINES" || true
else
  echo "missing: $LOG_PATH"
fi

echo
echo "== largest logs under $LOG_PATH =="
if [ -d "$LOG_PATH" ]; then
  find "$LOG_PATH" -xdev -type f -exec stat -c '%s %n' {} + 2>/dev/null |
    sort -rn | head -n "$MAX_LINES" || true
else
  echo "missing: $LOG_PATH"
fi
