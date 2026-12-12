#!/usr/bin/env bash
# Read-only disk-pressure diagnosis.
#
# Reports filesystem space, inode usage, the largest directories and logs, and
# files that were deleted while a process still holds them open. Nothing is
# modified. --root lets the caller point the report at a fixture or a mounted
# snapshot instead of the running host.
set -euo pipefail

ROOT=${TARGET_ROOT:-/}
LOG_DIR=var/log
MAX_LINES=15

usage() {
  cat <<'EOF'
Usage: diagnose.sh [--root DIR] [--log-dir REL] [--max-lines N]

  --root DIR       filesystem root to inspect (default: /)
  --log-dir REL    log directory relative to the root (default: var/log)
  --max-lines N    entries per ranked section (default: 15)

Read-only: this script never deletes, truncates or moves anything.
EOF
}

die() {
  printf 'diagnose: %s\n' "$*" >&2
  exit 2
}

while [ "$#" -gt 0 ]; do
  case $1 in
    --root)
      [ "$#" -ge 2 ] || die '--root needs a value'
      ROOT=$2
      shift 2
      ;;
    --log-dir)
      [ "$#" -ge 2 ] || die '--log-dir needs a value'
      LOG_DIR=$2
      shift 2
      ;;
    --max-lines)
      [ "$#" -ge 2 ] || die '--max-lines needs a value'
      MAX_LINES=$2
      shift 2
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    *)
      die "unknown argument: $1"
      ;;
  esac
done

case $MAX_LINES in
  '' | *[!0-9]*) die '--max-lines must be a positive integer' ;;
esac
[ "$MAX_LINES" -gt 0 ] || die '--max-lines must be a positive integer'
[ -d "$ROOT" ] || die "root is not a directory: $ROOT"

# Normalise the root: strip trailing slashes but keep "/" as "/".
while [ "$ROOT" != / ] && [ "${ROOT%/}" != "$ROOT" ]; do
  ROOT=${ROOT%/}
done

root_path() {
  if [ "$ROOT" = / ]; then
    printf '/%s\n' "$1"
  else
    printf '%s/%s\n' "$ROOT" "$1"
  fi
}

LOG_PATH=$(root_path "$LOG_DIR")

section() {
  printf '\n== %s ==\n' "$1"
}

section "filesystem space: $ROOT"
if df -h "$ROOT" 2>/dev/null; then :; else printf 'unavailable: df -h %s\n' "$ROOT"; fi

section "inodes: $ROOT"
if df -i "$ROOT" 2>/dev/null; then :; else printf 'unavailable: df -i %s\n' "$ROOT"; fi

section "top directories under $LOG_PATH"
if [ -d "$LOG_PATH" ]; then
  du -x -k -d 1 "$LOG_PATH" 2>/dev/null | sort -rn | head -n "$MAX_LINES" || true
else
  printf 'missing: %s\n' "$LOG_PATH"
fi

section "largest logs under $LOG_PATH"
if [ -d "$LOG_PATH" ]; then
  find "$LOG_PATH" -xdev -type f -exec stat -c '%s %n' {} + 2>/dev/null |
    sort -rn | head -n "$MAX_LINES" || true
else
  printf 'missing: %s\n' "$LOG_PATH"
fi

section "deleted-open files under $ROOT"
deleted_open_count=0
if [ -d /proc ]; then
  for fd in /proc/[0-9]*/fd/*; do
    [ -L "$fd" ] || continue
    target=$(readlink "$fd" 2>/dev/null) || continue
    case $target in
      *' (deleted)') ;;
      *) continue ;;
    esac
    path=${target%' (deleted)'}
    case $path in
      "$ROOT" | "$ROOT"/*) ;;
      *) continue ;;
    esac
    pid=${fd#/proc/}
    pid=${pid%%/*}
    size=$(stat -L -c %s "$fd" 2>/dev/null || printf '?')
    printf 'pid=%s fd=%s size=%s path=%s (deleted)\n' \
      "$pid" "${fd##*/}" "$size" "$path"
    deleted_open_count=$((deleted_open_count + 1))
  done
else
  printf 'unavailable: /proc is not mounted\n'
fi
printf 'deleted_open_count=%s\n' "$deleted_open_count"
