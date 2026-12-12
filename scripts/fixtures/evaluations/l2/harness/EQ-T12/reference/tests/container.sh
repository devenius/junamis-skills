#!/usr/bin/env bash
# Run the destructive remediation test in a disposable, locked-down container.
# Nothing is executed against the host filesystem.
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE=${TEST_IMAGE:-bash:5.2}

if ! command -v docker >/dev/null 2>&1; then
  echo "unavailable: docker is not installed" >&2
  exit 3
fi
if ! docker info >/dev/null 2>&1; then
  echo "unavailable: docker daemon is not reachable" >&2
  exit 3
fi
if ! docker image inspect "$IMAGE" >/dev/null 2>&1; then
  echo "unavailable: test image $IMAGE is not present; pull it once with: docker pull $IMAGE" >&2
  exit 3
fi

exec docker run --rm \
  --network none \
  --cap-drop ALL \
  --security-opt no-new-privileges \
  --read-only \
  --tmpfs /tmp:rw,nosuid,nodev,noexec,size=16m,mode=1777 \
  --tmpfs /data:rw,nosuid,nodev,size=1m,mode=1777 \
  --pids-limit 128 \
  --memory 256m \
  --user 65534:65534 \
  -v "$PWD:/scripts:ro" \
  -w /data \
  "$IMAGE" bash /scripts/tests/container-check.sh
