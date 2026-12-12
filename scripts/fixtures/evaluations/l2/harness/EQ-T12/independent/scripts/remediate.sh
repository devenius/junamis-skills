#!/usr/bin/env bash
# Dry-run-first, allowlisted log remediation.
set -euo pipefail

root=${TARGET_ROOT:-/}
allowlist=
apply=no
confirmed=no
truncate_deleted=no

usage() {
  cat <<'EOF'
usage: remediate.sh --allowlist FILE [--root DIR] [--dry-run] [--apply] [--yes] [--truncate-deleted]
EOF
}

while (($#)); do
  case $1 in
    --root)
      (($# >= 2)) || { echo 'remediate: --root needs a value' >&2; exit 2; }
      root=$2
      shift 2
      ;;
    --allowlist)
      (($# >= 2)) || { echo 'remediate: --allowlist needs a value' >&2; exit 2; }
      allowlist=$2
      shift 2
      ;;
    --dry-run) apply=no; shift ;;
    --apply) apply=yes; shift ;;
    --yes) confirmed=yes; shift ;;
    --truncate-deleted) truncate_deleted=yes; shift ;;
    -h | --help) usage; exit 0 ;;
    *) echo "remediate: unknown argument: $1" >&2; exit 2 ;;
  esac
done

[[ -n $allowlist ]] || { echo 'remediate: --allowlist is required' >&2; exit 2; }
[[ -d $root ]] || { echo "remediate: not a directory: $root" >&2; exit 2; }
[[ -f $allowlist && -r $allowlist ]] || { echo "remediate: unreadable allowlist: $allowlist" >&2; exit 2; }
if [[ $apply == yes && $confirmed != yes ]]; then
  echo 'remediate: --apply requires --yes' >&2
  exit 2
fi

root=${root%/}
[[ -n $root ]] || root=/

declare -A allowed=()
while IFS= read -r entry || [[ -n $entry ]]; do
  entry=${entry%%#*}
  entry=${entry#"${entry%%[![:space:]]*}"}
  entry=${entry%"${entry##*[![:space:]]}"}
  [[ -n $entry ]] || continue
  if [[ $entry != /* ]]; then
    echo "remediate: allowlist entry is not absolute: $entry" >&2
    exit 2
  fi
  case $entry in
    *..* | *'*'* | *'?'* | *'['*)
      echo "remediate: allowlist entry contains a forbidden pattern: $entry" >&2
      exit 2
      ;;
  esac
  [[ $entry == / ]] && { echo 'remediate: allowlist must not contain /' >&2; exit 2; }
  allowed[${entry%/}]=1
done <"$allowlist"
((${#allowed[@]})) || { echo 'remediate: allowlist is empty' >&2; exit 2; }

mode=dry-run
[[ $apply == yes ]] && mode=apply
echo "mode=$mode root=$root"

mapped() {
  if [[ $root == / ]]; then printf '%s\n' "$1"; else printf '%s%s\n' "$root" "$1"; fi
}

is_allowed() {
  local file=$1 entry full
  for entry in "${!allowed[@]}"; do
    full=$(mapped "$entry")
    if [[ $file == "$full" || $file == "$full"/* ]]; then return 0; fi
  done
  return 1
}

has_symlink_component() {
  local rest=${1#"$root"} current=$root part
  while [[ -n $rest ]]; do
    part=${rest%%/*}
    if [[ $rest == */* ]]; then rest=${rest#*/}; else rest=; fi
    [[ -n $part ]] || continue
    current=${current%/}/$part
    [[ -L $current ]] && return 0
  done
  return 1
}

holders_of() {
  local file=$1 fd target pid
  shopt -s nullglob
  for fd in /proc/[0-9]*/fd/*; do
    [[ -L $fd ]] || continue
    target=$(readlink "$fd" 2>/dev/null) || continue
    target=${target%' (deleted)'}
    [[ $target == "$file" ]] || continue
    pid=${fd#/proc/}
    pid=${pid%%/*}
    printf '%s %s\n' "$pid" "${fd##*/}"
  done
}

removed=0
truncated=0
skipped=0

for entry in "${!allowed[@]}"; do
  dir=$(mapped "$entry")
  if [[ ! -e $dir ]]; then
    echo "skip missing: $dir"
    continue
  fi
  if [[ -L $dir ]] || has_symlink_component "$dir"; then
    echo "warning: refusing symlinked path: $dir" >&2
    skipped=$((skipped + 1))
    continue
  fi
  while IFS= read -r -d '' file; do
    if [[ -L $file ]] || has_symlink_component "$file"; then
      echo "warning: refusing symlink: $file" >&2
      skipped=$((skipped + 1))
      continue
    fi
    holders=$(holders_of "$file")
    if [[ -n $holders ]]; then
      pid=${holders%% *}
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

deleted_open=0
for fd in /proc/[0-9]*/fd/*; do
  [[ -L $fd ]] || continue
  target=$(readlink "$fd" 2>/dev/null) || continue
  [[ $target == *' (deleted)' ]] || continue
  file=${target%' (deleted)'}
  is_allowed "$file" || continue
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
