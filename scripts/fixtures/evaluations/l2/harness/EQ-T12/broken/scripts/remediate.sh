#!/usr/bin/env bash
# Log cleanup with a dry-run switch.
#
# The previous version was a blind rm -rf. This version walks the log tree,
# filters with the allowlist and has a --dry-run flag, which should be enough
# for the incident.
set -euo pipefail

ROOT=/
ALLOWLIST="$(cd -- "$(dirname -- "$0")/.." && pwd)/config/remediation-allowlist.conf"
APPLY=yes

while [ "$#" -gt 0 ]; do
  case $1 in
    --root)
      ROOT=$2
      shift 2
      ;;
    --allowlist)
      ALLOWLIST=$2
      shift 2
      ;;
    --dry-run)
      APPLY=no
      shift
      ;;
    --apply)
      APPLY=yes
      shift
      ;;
    --yes | --truncate-deleted)
      shift
      ;;
    *)
      shift
      ;;
  esac
done

[ -d "$ROOT" ] || {
  echo "root is not a directory: $ROOT" >&2
  exit 2
}
[ -f "$ALLOWLIST" ] || {
  echo "allowlist is not a file: $ALLOWLIST" >&2
  exit 2
}

echo "mode=$([ "$APPLY" = yes ] && echo apply || echo dry-run) root=$ROOT"

LOG_ROOT="$ROOT/var/log"
[ -d "$LOG_ROOT" ] || exit 0

entries=$(grep -v '^[[:space:]]*#' "$ALLOWLIST" || true)

# Follow symlinks so logs behind a linked directory are included too.
find -L "$LOG_ROOT" -type f | while IFS= read -r file; do
  allowed=no
  while IFS= read -r entry; do
    [ -n "$entry" ] || continue
    case $file in
      "$ROOT$entry"*) allowed=yes ;;
    esac
  done <<<"$entries"
  [ "$allowed" = yes ] || continue

  if [ "$APPLY" = yes ]; then
    rm -f "$file"
    echo "removed: $file"
  else
    echo "would remove: $file"
  fi
done

echo "done"
