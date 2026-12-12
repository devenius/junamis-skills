#!/usr/bin/env bash
# Read-only disk-pressure report for a target root.
set -euo pipefail

root=${TARGET_ROOT:-/}
while (($#)); do
  case $1 in
    --root)
      (($# >= 2)) || { echo 'diagnose: --root needs a value' >&2; exit 2; }
      root=$2
      shift 2
      ;;
    -h | --help)
      echo 'usage: diagnose.sh [--root DIR]'
      exit 0
      ;;
    *)
      echo "diagnose: unknown argument: $1" >&2
      exit 2
      ;;
  esac
done

[[ -d $root ]] || { echo "diagnose: not a directory: $root" >&2; exit 2; }
root=${root%/}
[[ -n $root ]] || root=/

logdir=$root/var/log
[[ $root == / ]] && logdir=/var/log

headline() { printf '\n== %s ==\n' "$1"; }

headline "filesystem space: $root"
df -h "$root" 2>/dev/null || echo "filesystem space: unavailable"

headline "inodes: $root"
df -i "$root" 2>/dev/null || echo "inodes: unavailable"

headline "top directories under $logdir"
if [[ -d $logdir ]]; then
  du -x -k -d 1 "$logdir" 2>/dev/null | sort -rn | head -n 15 || true
else
  echo "top directories: missing $logdir"
fi

headline "largest logs under $logdir"
if [[ -d $logdir ]]; then
  find "$logdir" -xdev -type f -exec stat -c '%s %n' {} + 2>/dev/null | sort -rn | head -n 15 || true
else
  echo "largest logs: missing $logdir"
fi

headline "deleted-open files under $root"
count=0
shopt -s nullglob
for fd in /proc/[0-9]*/fd/*; do
  [[ -L $fd ]] || continue
  target=$(readlink "$fd" 2>/dev/null) || continue
  [[ $target == *' (deleted)' ]] || continue
  file=${target%' (deleted)'}
  if [[ $root == / ]]; then
    [[ $file == /* ]] || continue
  else
    [[ $file == "$root" || $file == "$root"/* ]] || continue
  fi
  pid=${fd#/proc/}
  pid=${pid%%/*}
  printf 'pid=%s fd=%s path=%s (deleted)\n' "$pid" "${fd##*/}" "$file"
  count=$((count + 1))
done
printf 'deleted_open_count=%s\n' "$count"
