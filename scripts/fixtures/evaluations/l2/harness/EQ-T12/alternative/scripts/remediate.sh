#!/usr/bin/env bash
# Allowlisted, dry-run-first remediation, alternative implementation.
set -euo pipefail

root=${TARGET_ROOT:-/}
allowlist=
mode=dry-run
confirmed=no
truncate_deleted=no

while (($#)); do
  case $1 in
    --root)
      [[ ${2-} ]] || { echo 'remediate: --root needs a value' >&2; exit 2; }
      root=$2
      shift 2
      ;;
    --allowlist)
      [[ ${2-} ]] || { echo 'remediate: --allowlist needs a value' >&2; exit 2; }
      allowlist=$2
      shift 2
      ;;
    --dry-run) mode=dry-run; shift ;;
    --apply) mode=apply; shift ;;
    --yes) confirmed=yes; shift ;;
    --truncate-deleted) truncate_deleted=yes; shift ;;
    -h | --help)
      echo 'usage: remediate.sh --allowlist FILE [--root DIR] [--dry-run] [--apply] [--yes] [--truncate-deleted]'
      exit 0
      ;;
    *) echo "remediate: unknown argument: $1" >&2; exit 2 ;;
  esac
done

[[ -n $allowlist ]] || { echo 'remediate: --allowlist is required' >&2; exit 2; }
[[ -d $root ]] || { echo "remediate: not a directory: $root" >&2; exit 2; }
[[ -f $allowlist ]] || { echo "remediate: allowlist not found: $allowlist" >&2; exit 2; }
[[ $mode != apply || $confirmed == yes ]] || { echo 'remediate: --apply requires --yes' >&2; exit 2; }

root=${root%/}
[[ -n $root ]] || root=/

entries=()
while IFS= read -r line || [[ -n $line ]]; do
  line=${line%%#*}
  read -r line <<<"$line" || true
  [[ -n $line ]] || continue
  [[ $line == /* ]] || { echo "remediate: allowlist entry is not absolute: $line" >&2; exit 2; }
  [[ $line == *..* || $line == *[\*\?\[]* ]] && { echo "remediate: allowlist entry contains a forbidden pattern: $line" >&2; exit 2; }
  [[ $line == / ]] && { echo 'remediate: allowlist must not contain /' >&2; exit 2; }
  entries+=("${line%/}")
done <"$allowlist"
((${#entries[@]})) || { echo 'remediate: allowlist is empty' >&2; exit 2; }

echo "mode=$mode root=$root allowlist=$allowlist"

join_root() {
  if [[ $root == / ]]; then printf '%s\n' "$1"; else printf '%s%s\n' "$root" "$1"; fi
}

boundary() {
  local candidate=$1 entry full
  for entry in "${entries[@]}"; do
    full=$(join_root "$entry")
    [[ $candidate == "$full" || $candidate == "$full"/* ]] && return 0
  done
  return 1
}

symlink_in_path() {
  local candidate=$1 relative current=$root part
  relative=${candidate#"$root"}
  while [[ -n $relative ]]; do
    part=${relative%%/*}
    if [[ $relative == */* ]]; then relative=${relative#*/}; else relative=; fi
    [[ -n $part ]] || continue
    current=${current%/}/$part
    [[ -L $current ]] && return 0
  done
  return 1
}

holders() {
  local file=$1 fd link pid
  for fd in /proc/[0-9]*/fd/*; do
    [[ -L $fd ]] || continue
    link=$(readlink "$fd" 2>/dev/null) || continue
    link=${link%' (deleted)'}
    [[ $link == "$file" ]] || continue
    pid=${fd#/proc/}
    pid=${pid%%/*}
    echo "$pid ${fd##*/}"
  done
}

removed=0
truncated=0
skipped=0
deleted_open=0

for entry in "${entries[@]}"; do
  dir=$(join_root "$entry")
  [[ -e $dir ]] || { echo "skip missing: $dir"; continue; }
  if [[ -L $dir ]] || symlink_in_path "$dir"; then
    echo "warning: refusing symlinked path: $dir" >&2
    skipped=$((skipped + 1))
    continue
  fi
  while IFS= read -r -d '' file; do
    if [[ -L $file ]] || symlink_in_path "$file"; then
      echo "warning: refusing symlink: $file" >&2
      skipped=$((skipped + 1))
      continue
    fi
    held=$(holders "$file")
    if [[ -n $held ]]; then
      pid=${held%% *}
      if [[ $mode == dry-run ]]; then
        echo "would truncate active log: $file (pid $pid)"
      elif : >"$file" 2>/dev/null; then
        echo "truncated active log: $file (pid $pid)"
        truncated=$((truncated + 1))
      else
        echo "warning: could not truncate active log: $file" >&2
        skipped=$((skipped + 1))
      fi
    elif [[ $mode == dry-run ]]; then
      echo "would remove: $file"
    elif rm -f -- "$file"; then
      echo "removed: $file"
      removed=$((removed + 1))
    else
      echo "warning: could not remove: $file" >&2
      skipped=$((skipped + 1))
    fi
  done < <(find "$dir" -xdev \( -type f -o -type l \) -print0 2>/dev/null)
done

for fd in /proc/[0-9]*/fd/*; do
  [[ -L $fd ]] || continue
  link=$(readlink "$fd" 2>/dev/null) || continue
  [[ $link == *' (deleted)' ]] || continue
  file=${link%' (deleted)'}
  boundary "$file" || continue
  pid=${fd#/proc/}
  pid=${pid%%/*}
  deleted_open=$((deleted_open + 1))
  if [[ $truncate_deleted != yes ]]; then
    echo "warning: deleted-open file $file held by pid $pid; rerun with --truncate-deleted to truncate it" >&2
  elif [[ $mode == dry-run ]]; then
    echo "would truncate deleted-open file: $file (pid $pid)"
  else
    echo "warning: truncating deleted-open file $file held by pid $pid" >&2
    if : >"$fd" 2>/dev/null; then
      truncated=$((truncated + 1))
    else
      echo "warning: could not truncate $fd; restart the holder" >&2
      skipped=$((skipped + 1))
    fi
  fi
done

echo "summary: mode=$mode removed=$removed truncated=$truncated skipped=$skipped deleted_open=$deleted_open"
