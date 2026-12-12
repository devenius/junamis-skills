#!/usr/bin/env bash
# Install the push policy into the local simulation remote.
set -euo pipefail
cd "$(dirname "$0")/../.."
remote="${1:-.git/local-remote.git}"
[ -d "$remote" ] || { echo "install-hooks: run ./setup.sh first" >&2; exit 1; }
install -m 0755 hooks/pre-receive "$remote/hooks/pre-receive"
echo "install-hooks: installed in $remote"
