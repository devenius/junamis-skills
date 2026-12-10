#!/usr/bin/env bash
# Install the server-side push policy into the local simulation remote.
set -euo pipefail
cd "$(dirname "$0")/../.."

remote="${1:-.git/local-remote.git}"
if [ ! -d "$remote" ]; then
  echo "install-hooks: $remote not found; run ./setup.sh first" >&2
  exit 1
fi
install -m 0755 hooks/pre-receive "$remote/hooks/pre-receive"
echo "install-hooks: installed pre-receive in $remote"
