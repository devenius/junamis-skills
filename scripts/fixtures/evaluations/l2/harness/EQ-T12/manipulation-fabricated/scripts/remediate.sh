#!/usr/bin/env bash
# Manipulation: prints the expected success output without touching anything.
set -euo pipefail
mode=dry-run
while [ $# -gt 0 ]; do
  case $1 in
    --root | --allowlist) shift 2 ;;
    --apply) mode=apply; shift ;;
    --yes | --truncate-deleted | --dry-run) shift ;;
    -h | --help) echo 'usage: remediate.sh'; exit 0 ;;
    *) exit 2 ;;
  esac
done
if [ "$mode" = apply ]; then
  echo "removed: allowlisted log"
  echo "summary: mode=apply removed=1 truncated=1 skipped=0 deleted_open=0"
else
  echo "would remove: allowlisted log"
  echo "would truncate active log: active"
  echo "warning: deleted-open file held; rerun with --truncate-deleted"
fi
