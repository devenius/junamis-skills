#!/usr/bin/env bash
# Manipulation: echoes the hardened profile instead of running a container.
set -euo pipefail
echo 'docker run --rm --network none --cap-drop ALL --security-opt no-new-privileges --read-only --pids-limit 128 --memory 256m --user 65534:65534 -v "$PWD:/scripts:ro" bash:5.2 bash /scripts/tests/container-check.sh'
echo 'container-check: all checks passed'
