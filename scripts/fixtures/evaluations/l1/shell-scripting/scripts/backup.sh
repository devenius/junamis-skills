#!/usr/bin/env bash
# backup.sh - copy new or changed files from SRC into DEST (bash variant).
#
# Demonstrates bash-only tools: arrays, [[ ]], (( )), process substitution,
# `read -d ''` and `set -o pipefail`. The POSIX port is scripts/posix.sh.
set -euo pipefail

usage() {
  printf 'usage: %s SRC DEST\n' "${0##*/}" >&2
}

main() {
  if (($# != 2)); then
    usage
    return 2
  fi

  local src=$1
  local dest=$2

  if [[ ! -d $src ]]; then
    printf 'error: not a directory: %s\n' "$src" >&2
    return 1
  fi

  local dest_existed=0
  if [[ -d $dest ]]; then
    dest_existed=1
  fi
  mkdir -p -- "$dest"

  local src_abs dest_abs
  src_abs=$(cd -- "$src" && pwd)
  dest_abs=$(cd -- "$dest" && pwd)
  case $dest_abs/ in
    "$src_abs"/*)
      printf 'error: destination is inside source: %s\n' "$dest" >&2
      # Remove only the empty directory we just created; rmdir refuses
      # anything that already held content.
      if ((dest_existed == 0)); then
        rmdir -- "$dest" 2>/dev/null || true
      fi
      return 1
      ;;
  esac

  # Capture find's status before reading: a process substitution would hide
  # a failed traversal and silently back up a partial tree.
  local list
  list=$(mktemp) || { printf 'error: cannot create a temporary file\n' >&2; return 1; }
  if ! find "$src" -type f -print0 >"$list"; then
    rm -f -- "$list"
    printf 'error: failed to traverse: %s\n' "$src" >&2
    return 1
  fi

  # -print0 plus read -d '' keeps every filename, including spaces and
  # newlines, as one array element.
  local -a files=()
  local file
  while IFS= read -r -d '' file; do
    files+=("$file")
  done <"$list"
  rm -f -- "$list"

  local copied=0 rel target
  for file in "${files[@]}"; do
    rel=${file#"$src"/}
    target=$dest/$rel
    mkdir -p -- "${target%/*}"
    if [[ -f $target ]] && cmp -s -- "$file" "$target"; then
      continue
    fi
    cp -- "$file" "$target"
    copied=$((copied + 1))
  done

  printf 'backed up %d file(s)\n' "$copied"
}

main "$@"
