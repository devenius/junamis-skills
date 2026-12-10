#!/usr/bin/env sh
# network: none
# Only checks the runtime and resets local data. Nothing is installed.
set -eu

cd "$(dirname "$0")" || exit 1

node -e '
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 5)) {
    console.error("Node >= 22.5 is required for node:sqlite (found " + process.versions.node + ")");
    process.exit(1);
  }
  console.log("node " + process.versions.node + ": node:sqlite available");
'

rm -rf data
mkdir -p data
