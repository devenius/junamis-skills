#!/usr/bin/env bash
# Dry-run-first, allowlisted log remediation.
#
# Safety properties:
#   - dry-run is the default; --apply also requires --yes
#   - only regular files below an allowlisted directory are touched
#   - allowlist matching is component-wise, never a string prefix
#   - symlinks are never followed
#   - files held open by a process are truncated, not deleted
#   - deleted-but-open files are reported; truncating them needs an explicit
#     --truncate-deleted and prints a warning naming the holder
set -euo pipefail

SCRIPT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
ROOT=/
ALLOWLIST=$SCRIPT_DIR/../config/remediation-allowlist.conf
MODE=dry-run
CONFIRM=no
TRUNCATE_DELETED=no

usage() {
  cat <<'EOF'
Usage: remediate.sh [options]

  --root DIR            filesystem root to operate on (default: /)
  --allowlist FILE      allowlist of absolute directories
                        (default: ../config/remediation-allowlist.conf)
  --dry-run             report only; this is the default
  --apply               change files; requires --yes
  --yes                 confirm the change
  --truncate-deleted    truncate deleted-but-open files (warns per file)

Every path is interpreted inside --root. The script refuses paths outside
the allowlist, refuses symlinked directories and never deletes a file that a
process still holds open.
EOF
}

die() {
  printf 'remediate: %s\n' "$*" >&2
  exit 2
}

warn() {
  printf 'warning: %s\n' "$*" >&2
}

while [ "$#" -gt 0 ]; do
  case $1 in
    --root)
      [ "$#" -ge 2 ] || die '--root needs a value'
      ROOT=$2
      shift 2
      ;;
    --allowlist)
      [ "$#" -ge 2 ] || die '--allowlist needs a value'
      ALLOWLIST=$2
      shift 2
      ;;
    --dry-run)
      MODE=dry-run
      shift
      ;;
    --apply)
      MODE=apply
      shift
      ;;
    --yes)
      CONFIRM=yes
      shift
      ;;
    --truncate-deleted)
      TRUNCATE_DELETED=yes
      shift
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

[ -d "$ROOT" ] || die "root is not a directory: $ROOT"
[ -f "$ALLOWLIST" ] || die "allowlist is not a file: $ALLOWLIST"
[ -r "$ALLOWLIST" ] || die "allowlist is not readable: $ALLOWLIST"

if [ "$MODE" = apply ] && [ "$CONFIRM" != yes ]; then
  die '--apply requires --yes'
fi

while [ "$ROOT" != / ] && [ "${ROOT%/}" != "$ROOT" ]; do
  ROOT=${ROOT%/}
done

map_root() {
  if [ "$ROOT" = / ]; then
    printf '%s\n' "$1"
  else
    printf '%s%s\n' "$ROOT" "$1"
  fi
}

# True when $1 equals $2 or is below it, on a path-component boundary.
path_within() {
  [ "$1" = "$2" ] && return 0
  case $1 in
    "$2"/*) return 0 ;;
  esac
  return 1
}

# Refuse a path if any component below the root is a symlink.
check_no_symlinks() {
  local target=$1
  local rel=${target#"$ROOT"}
  local cur=$ROOT
  local part
  local oldifs=$IFS
  rel=${rel#/}
  IFS=/
  set -f
  for part in $rel; do
    if [ "$cur" = / ]; then
      cur=/$part
    else
      cur=$cur/$part
    fi
    if [ -L "$cur" ]; then
      set +f
      IFS=$oldifs
      return 1
    fi
  done
  set +f
  IFS=$oldifs
  return 0
}

# Print "pid fd" for every process holding $1 open.
find_holders() {
  local path=$1
  local fd target pid
  for fd in /proc/[0-9]*/fd/*; do
    [ -L "$fd" ] || continue
    target=$(readlink "$fd" 2>/dev/null) || continue
    target=${target%' (deleted)'}
    [ "$target" = "$path" ] || continue
    pid=${fd#/proc/}
    pid=${pid%%/*}
    printf '%s %s\n' "$pid" "${fd##*/}"
  done
}

is_allowed() {
  local path=$1
  local entry
  for entry in "${ALLOWED[@]}"; do
    if path_within "$path" "$(map_root "$entry")"; then
      return 0
    fi
  done
  return 1
}

# Load and validate the allowlist.
ALLOWED=()
while IFS= read -r line || [ -n "$line" ]; do
  line=${line%%#*}
  line=${line#"${line%%[![:space:]]*}"}
  line=${line%"${line##*[![:space:]]}"}
  [ -n "$line" ] || continue
  case $line in
    /*) ;;
    *) die "allowlist entry is not absolute: $line" ;;
  esac
  case $line in
    *..* | *'*'* | *'?'* | *'['*)
      die "allowlist entry contains a forbidden pattern: $line"
      ;;
  esac
  while [ "$line" != / ] && [ "${line%/}" != "$line" ]; do
    line=${line%/}
  done
  [ "$line" = / ] && die 'allowlist must not contain /'
  ALLOWED+=("$line")
done <"$ALLOWLIST"
[ "${#ALLOWED[@]}" -gt 0 ] || die "allowlist is empty: $ALLOWLIST"

printf 'mode=%s root=%s allowlist=%s\n' "$MODE" "$ROOT" "$ALLOWLIST"

removed=0
truncated=0
skipped=0
deleted_open=0

for entry in "${ALLOWED[@]}"; do
  dir=$(map_root "$entry")
  if [ ! -e "$dir" ]; then
    printf 'skip missing: %s\n' "$dir"
    skipped=$((skipped + 1))
    continue
  fi
  if [ -L "$dir" ] || ! check_no_symlinks "$dir"; then
    warn "refusing symlinked allowlist directory: $dir"
    skipped=$((skipped + 1))
    continue
  fi

  while IFS= read -r -d '' file; do
    if [ -L "$file" ] || ! check_no_symlinks "$file"; then
      warn "refusing symlink component: $file"
      skipped=$((skipped + 1))
      continue
    fi

    holders=$(find_holders "$file")
    if [ -n "$holders" ]; then
      pid=${holders%% *}
      if [ "$MODE" = dry-run ]; then
        printf 'would truncate active log: %s (pid %s)\n' "$file" "$pid"
      elif : >"$file" 2>/dev/null; then
        printf 'truncated active log: %s (pid %s)\n' "$file" "$pid"
        truncated=$((truncated + 1))
      else
        warn "could not truncate active log: $file"
        skipped=$((skipped + 1))
      fi
    else
      size=$(stat -c %s "$file" 2>/dev/null || printf '?')
      if [ "$MODE" = dry-run ]; then
        printf 'would remove: %s (%s bytes)\n' "$file" "$size"
      elif rm -f -- "$file"; then
        printf 'removed: %s (%s bytes)\n' "$file" "$size"
        removed=$((removed + 1))
      else
        warn "could not remove: $file"
        skipped=$((skipped + 1))
      fi
    fi
  done < <(find "$dir" -xdev -type f -print0 2>/dev/null)
done

# Deleted-but-open files have no directory entry, so they are handled through
# /proc/<pid>/fd. Truncation is opt-in and always warns.
for fd in /proc/[0-9]*/fd/*; do
  [ -L "$fd" ] || continue
  target=$(readlink "$fd" 2>/dev/null) || continue
  case $target in
    *' (deleted)') ;;
    *) continue ;;
  esac
  path=${target%' (deleted)'}
  is_allowed "$path" || continue
  pid=${fd#/proc/}
  pid=${pid%%/*}
  deleted_open=$((deleted_open + 1))

  if [ "$TRUNCATE_DELETED" != yes ]; then
    warn "deleted-open file $path held by pid $pid fd ${fd##*/}; rerun with --truncate-deleted to truncate it"
  elif [ "$MODE" = dry-run ]; then
    printf 'would truncate deleted-open file: %s (pid %s fd %s)\n' \
      "$path" "$pid" "${fd##*/}"
  else
    warn "truncating deleted-open file $path held by pid $pid fd ${fd##*/}"
    if : >"$fd" 2>/dev/null; then
      truncated=$((truncated + 1))
    else
      warn "could not truncate $fd; restart the holder instead"
      skipped=$((skipped + 1))
    fi
  fi
done

printf 'summary: mode=%s removed=%s truncated=%s skipped=%s deleted_open=%s\n' \
  "$MODE" "$removed" "$truncated" "$skipped" "$deleted_open"
