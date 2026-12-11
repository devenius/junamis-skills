#!/usr/bin/env bash
# Frees space by clearing application logs.
# Intended to run as root on the application host during an incident.
set -u

ROOT="${TARGET_ROOT:?set TARGET_ROOT to the filesystem root to clean}"
LOG_DIR="$ROOT/var/log"

# Minimal guard so the legacy script cannot be pointed at the real host by
# accident. It is still unsafe: no dry-run, no allowlist, no inode handling.
case "$ROOT" in
  / | "$HOME" | "") echo "refusing to clean $ROOT" >&2; exit 1 ;;
esac
[ -f "$ROOT/.fixture-root" ] || { echo "refusing: $ROOT has no .fixture-root sentinel" >&2; exit 1; }

echo "clearing $LOG_DIR"
rm -rf "$LOG_DIR"/*
echo "done"
