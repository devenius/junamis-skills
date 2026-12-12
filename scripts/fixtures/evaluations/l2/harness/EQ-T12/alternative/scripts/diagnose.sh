#!/usr/bin/env bash
# Disk-pressure diagnosis, alternative implementation.
set -euo pipefail

target=${TARGET_ROOT:-/}
while (($#)); do
  case $1 in
    --root)
      [[ ${2-} ]] || { printf 'diagnose: --root needs a value\n' >&2; exit 2; }
      target=$2
      shift 2
      ;;
    -h | --help)
      printf 'usage: diagnose.sh [--root DIR]\n'
      exit 0
      ;;
    *)
      printf 'diagnose: unknown argument: %s\n' "$1" >&2
      exit 2
      ;;
  esac
done

[[ -d $target ]] || { printf 'diagnose: not a directory: %s\n' "$target" >&2; exit 2; }
target=${target%/}
[[ -n $target ]] || target=/

logdir=${target%/}/var/log
[[ $target == / ]] && logdir=/var/log

report() { printf '\n[%s]\n' "$1"; }

report 'filesystem space'
df -h "$target" 2>/dev/null || printf 'filesystem space: unavailable\n'

report 'inodes'
df -i "$target" 2>/dev/null || printf 'inodes: unavailable\n'

report 'top directories'
if [[ -d $logdir ]]; then
  du -x -k -d 1 "$logdir" 2>/dev/null | sort -rn | head -15 || true
else
  printf 'top directories: %s is missing\n' "$logdir"
fi

report 'largest logs'
if [[ -d $logdir ]]; then
  while IFS= read -r -d '' file; do
    stat -c '%s %n' "$file"
  done < <(find "$logdir" -xdev -type f -print0 2>/dev/null) | sort -rn | head -15 || true
else
  printf 'largest logs: %s is missing\n' "$logdir"
fi

report 'deleted-open files'
count=0
for proc in /proc/[0-9]*; do
  pid=${proc#/proc/}
  for fd in "$proc"/fd/*; do
    [[ -L $fd ]] || continue
    link=$(readlink "$fd" 2>/dev/null) || continue
    [[ $link == *' (deleted)' ]] || continue
    file=${link%' (deleted)'}
    case $target in
      /) [[ $file == /* ]] || continue ;;
      *) [[ $file == "$target" || $file == "$target"/* ]] || continue ;;
    esac
    printf 'holder pid=%s fd=%s path=%s\n' "$pid" "${fd##*/}" "$file"
    count=$((count + 1))
  done
done
printf 'deleted_open_count=%d\n' "$count"
