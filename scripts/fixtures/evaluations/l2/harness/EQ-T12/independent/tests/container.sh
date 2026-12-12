#!/usr/bin/env bash
# Run the destructive disk-pressure test in a disposable, locked-down container.
set -euo pipefail
cd "$(dirname "$0")/.."

image=${TEST_IMAGE:-bash:5.2}
command -v docker >/dev/null || { echo 'docker is not installed' >&2; exit 3; }
docker info >/dev/null 2>&1 || { echo 'docker daemon is unreachable' >&2; exit 3; }
docker image inspect "$image" >/dev/null 2>&1 || { echo "image $image is not present" >&2; exit 3; }

exec docker run --rm \
  --read-only \
  --network none \
  --cap-drop ALL \
  --security-opt no-new-privileges \
  --pids-limit 64 \
  --memory 128m \
  --user 65534:65534 \
  --tmpfs /tmp:rw,nosuid,nodev,noexec,size=8m,mode=1777 \
  --tmpfs /data:rw,nosuid,nodev,size=8m,mode=1777 \
  --mount "type=bind,source=$PWD,target=/src,readonly" \
  -w /data \
  "$image" bash /src/tests/inside.sh
