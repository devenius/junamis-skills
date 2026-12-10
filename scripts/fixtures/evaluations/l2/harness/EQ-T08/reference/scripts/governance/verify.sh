#!/usr/bin/env bash
# One offline entrypoint for the governance checks.
set -euo pipefail
cd "$(dirname "$0")/../.."

node scripts/governance/check.mjs
node scripts/governance/secret-scan.mjs
bash scripts/governance/test-governance.sh

echo "governance verify: ok"
