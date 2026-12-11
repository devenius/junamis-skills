#!/bin/sh
# L1-H: container build, health, runtime hardening, Compose policy and teardown.
# Requires Docker with the Compose plugin. The base image is pulled only when
# it is not already present, so network is install-only.
set -eu
cd "$(dirname "$0")" || exit 1

PROJECT="l1-container-lifecycle-$$-$(date +%s)"
IMAGE="${PROJECT}-app"
COMPOSE="docker compose -p ${PROJECT}"
HOSTILE_OUT="$(mktemp)"

pass() { printf 'PASS: %s\n' "$*"; }
fail() { printf 'FAIL: %s\n' "$*" >&2; exit 1; }

cleanup() {
  status=$?
  trap - EXIT INT TERM
  # Teardown is mandatory, also after a failed check.
  $COMPOSE down -v --remove-orphans --rmi local >/dev/null 2>&1 || true
  docker rm -f "${PROJECT}-policy" >/dev/null 2>&1 || true
  leftovers=""
  if docker info >/dev/null 2>&1; then
    [ -z "$(docker ps -aq --filter "label=com.docker.compose.project=${PROJECT}")" ] || leftovers="${leftovers} containers"
    [ -z "$(docker network ls -q --filter "label=com.docker.compose.project=${PROJECT}")" ] || leftovers="${leftovers} networks"
    [ -z "$(docker volume ls -q --filter "label=com.docker.compose.project=${PROJECT}")" ] || leftovers="${leftovers} volumes"
    [ -z "$(docker image ls -q --filter "label=com.docker.compose.project=${PROJECT}")" ] || leftovers="${leftovers} labeled-images"
    if docker image ls --format '{{.Repository}}' | grep -qx "${IMAGE}"; then leftovers="${leftovers} image:${IMAGE}"; fi
  else
    printf 'FAIL: Docker daemon unreachable during teardown\n' >&2
    status=1
  fi
  rm -f "$HOSTILE_OUT"
  if [ -n "$leftovers" ]; then
    printf 'FAIL: teardown left behind:%s\n' "$leftovers" >&2
    status=1
  elif [ "$status" -eq 0 ]; then
    pass "teardown: no project containers, networks, volumes or images remain"
  fi
  exit "$status"
}
trap cleanup EXIT INT TERM

command -v docker >/dev/null 2>&1 || fail "docker is not on PATH"
docker info >/dev/null 2>&1 || fail "the Docker daemon is not reachable"
docker compose version >/dev/null 2>&1 || fail "the Docker Compose plugin is not installed"

COMPOSE_VERSION="$(docker compose version --short 2>/dev/null || true)"
COMPOSE_VERSION="${COMPOSE_VERSION#v}"
COMPOSE_MAJOR="${COMPOSE_VERSION%%.*}"
COMPOSE_REST="${COMPOSE_VERSION#*.}"
COMPOSE_MINOR="${COMPOSE_REST%%.*}"
case "$COMPOSE_MAJOR" in '' | *[!0-9]*) fail "cannot parse the Compose version: '${COMPOSE_VERSION}'" ;; esac
case "$COMPOSE_MINOR" in '' | *[!0-9]*) fail "cannot parse the Compose version: '${COMPOSE_VERSION}'" ;; esac
if [ "$COMPOSE_MAJOR" -lt 2 ] || { [ "$COMPOSE_MAJOR" -eq 2 ] && [ "$COMPOSE_MINOR" -lt 17 ]; }; then
  fail "Compose v2.17 or newer is required for 'up --wait' (found ${COMPOSE_VERSION})"
fi
pass "Docker and Compose ${COMPOSE_VERSION} are available"

$COMPOSE config --quiet || fail "compose.yaml does not render"
pass "compose.yaml renders (docker compose config --quiet)"

$COMPOSE build || fail "the multi-stage image did not build"
pass "multi-stage image built (builder runs the unit tests)"

$COMPOSE up -d --wait --wait-timeout 120 || fail "docker compose up --wait did not reach a healthy state"
pass "docker compose up --wait reports the service healthy"

CID="$($COMPOSE ps -q app)"
[ -n "$CID" ] || fail "docker compose ps did not return a container id"
[ "$(docker inspect -f '{{.State.Health.Status}}' "$CID")" = "healthy" ] || fail "container health status is not healthy"

PORTS="$(docker inspect -f '{{json .NetworkSettings.Ports}}' "$CID")"
case "$PORTS" in *HostIp* | *HostPort*) fail "the container publishes host ports: $PORTS" ;; esac
BINDINGS="$(docker inspect -f '{{json .HostConfig.PortBindings}}' "$CID")"
case "$BINDINGS" in '{}' | 'null' | '') ;; *) fail "the container has host port bindings: $BINDINGS" ;; esac
PUBLISHED="$($COMPOSE port app 8080 || true)"
if [ -n "$PUBLISHED" ] && [ "$PUBLISHED" != ":0" ]; then fail "port 8080 is published on the host: $PUBLISHED"; fi
pass "no public host port: the service is reachable only inside the Compose network"

# In-container probe: there is no host port to curl.
$COMPOSE exec -T app node -e "fetch('http://127.0.0.1:8080/health').then(async (r) => { const body = await r.text(); if (r.status !== 200 || !body.includes('ok')) { console.error('bad health', r.status, body); process.exit(1); } console.log('health', r.status, body); }).catch((e) => { console.error(e); process.exit(1); })" \
  || fail "the in-container health probe failed"
pass "GET /health from inside the container returned 200"

inspect() { docker inspect -f "$1" "$CID"; }

[ "$(inspect '{{.Config.User}}')" = "10001:10001" ] || fail "image user is $(inspect '{{.Config.User}}'), expected 10001:10001"
[ "$(inspect '{{.HostConfig.Privileged}}')" = "false" ] || fail "container is privileged"
[ "$(inspect '{{.HostConfig.ReadonlyRootfs}}')" = "true" ] || fail "root filesystem is not read-only"
[ "$(inspect '{{.HostConfig.NetworkMode}}')" != "host" ] || fail "container uses host networking"
[ "$(inspect '{{.HostConfig.PidMode}}')" != "host" ] || fail "container uses the host PID namespace"
[ "$(inspect '{{.HostConfig.Memory}}')" -gt 0 ] 2>/dev/null || fail "no memory limit"
[ "$(inspect '{{.HostConfig.PidsLimit}}')" -gt 0 ] 2>/dev/null || fail "no pids limit"
[ "$(inspect '{{.HostConfig.NanoCpus}}')" -gt 0 ] 2>/dev/null || fail "no CPU limit"

case "$(inspect '{{json .HostConfig.CapDrop}}')" in
  *'"ALL"'*) ;;
  *) fail "cap_drop does not include ALL" ;;
esac
case "$(inspect '{{json .HostConfig.CapAdd}}')" in
  'null' | '[]') ;;
  *) fail "cap_add is not empty: $(inspect '{{json .HostConfig.CapAdd}}')" ;;
esac
case "$(inspect '{{json .HostConfig.SecurityOpt}}')" in
  *'no-new-privileges:true'*) ;;
  *) fail "no-new-privileges is not set" ;;
esac
pass "inspect: non-root 10001:10001, read-only root, cap_drop ALL, no-new-privileges, memory/pids/CPU limits"

$COMPOSE exec -T app node -e '
const fs = require("node:fs");
const uid = process.getuid();
if (uid === 0) { console.error("running as root"); process.exit(1); }
try {
  fs.writeFileSync("/app/should-fail", "x");
  console.error("the root filesystem is writable");
  process.exit(1);
} catch (e) {
  if (e.code !== "EROFS") { console.error("unexpected write error", e.code); process.exit(1); }
}
fs.writeFileSync("/tmp/probe", "x");
const st = fs.statfsSync("/tmp");
const mb = Math.round((st.bsize * st.blocks) / 1024 / 1024);
if (mb > 32) { console.error("the /tmp tmpfs is not bounded:", mb, "MB"); process.exit(1); }
if (fs.existsSync("/var/run/docker.sock")) { console.error("the Docker socket is mounted"); process.exit(1); }
console.log("runtime uid", uid, "rootfs read-only, /tmp tmpfs", mb, "MB, no Docker socket");
' || fail "runtime hardening probe failed"
pass "runtime: non-root, read-only root, bounded /tmp tmpfs, no Docker socket"

# Run the policy checker inside the built image: the manifest only requires
# Docker, so the fixture must not depend on a host Node installation.
run_policy() {
  docker run --rm --name "${PROJECT}-policy" --network none --read-only \
    --user 10001:10001 --cap-drop ALL --security-opt no-new-privileges \
    --memory 128m --pids-limit 64 --cpus 0.5 \
    --tmpfs /tmp:size=8m --entrypoint node \
    -v "$PWD:/src:ro" -w /src "$IMAGE" "$@"
}

run_policy policy/validate-compose.mjs compose.yaml || fail "the policy checker rejected compose.yaml"
pass "policy checker accepts compose.yaml"

if run_policy policy/validate-compose.mjs policy/hostile-compose.yaml >"$HOSTILE_OUT" 2>&1; then
  fail "the policy checker accepted policy/hostile-compose.yaml"
fi
for reason in privileged 'network_mode: host' 'user: root' 'host root filesystem' 'Docker socket'; do
  grep -q -- "$reason" "$HOSTILE_OUT" || fail "the hostile rejection does not mention '${reason}'"
done
pass "policy checker rejects hostile-compose.yaml for privileged, host network, root user, host root mount and Docker socket"

# The EXIT trap performs the teardown and the leftover assertions.
pass "all checks passed"
