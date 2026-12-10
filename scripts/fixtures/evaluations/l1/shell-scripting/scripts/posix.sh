#!/bin/sh
# posix.sh - copy new or changed files from SRC into DEST (POSIX variant).
#
# Portable subset: no arrays, no local, no [[ ]], no pipefail and no process
# substitution. Uses "$@" for the argument list, [ ] tests, $(( )) arithmetic
# and a redirected while loop so the counter is not lost to a subshell.
set -eu

usage() {
  printf 'usage: %s SRC DEST\n' "${0##*/}" >&2
}

main() {
  if [ "$#" -ne 2 ]; then
    usage
    return 2
  fi

  src=$1
  dest=$2

  if [ ! -d "$src" ]; then
    printf 'error: not a directory: %s\n' "$src" >&2
    return 1
  fi

  dest_existed=0
  if [ -d "$dest" ]; then
    dest_existed=1
  fi
  mkdir -p "$dest" || return 1

  src_abs=$(cd "$src" && pwd) || return 1
  dest_abs=$(cd "$dest" && pwd) || return 1
  case "$dest_abs/" in
    "$src_abs"/*)
      printf 'error: destination is inside source: %s\n' "$dest" >&2
      # Remove only the empty directory we just created; rmdir refuses
      # anything that already held content.
      if [ "$dest_existed" -eq 0 ]; then
        rmdir "$dest" 2>/dev/null || true
      fi
      return 1
      ;;
  esac

  # A temp file keeps filenames with spaces intact and avoids the piped-while
  # subshell that would discard the counter. Filenames containing newlines
  # are out of scope here; the bash variant handles them with -print0.
  list=${TMPDIR:-/tmp}/backup-list.$$
  trap 'rm -f "$list"' EXIT HUP INT TERM
  # No pipefail in POSIX sh, so capture find's status before sorting.
  if ! find "$src" -type f >"$list"; then
    printf 'error: failed to traverse: %s\n' "$src" >&2
    return 1
  fi
  LC_ALL=C sort -o "$list" "$list" || return 1

  copied=0
  while IFS= read -r file; do
    rel=${file#"$src"/}
    target=$dest/$rel
    dir=${target%/*}
    mkdir -p "$dir" || return 1
    if [ -f "$target" ] && cmp -s "$file" "$target"; then
      continue
    fi
    cp "$file" "$target" || return 1
    copied=$((copied + 1))
  done < "$list"

  printf 'backed up %d file(s)\n' "$copied"
}

main "$@"
