#!/bin/sh
# L1-G: Redis cache-aside with invalidation, a stampede lease and the Query
# Engine, exercised against a disposable, digest-pinned Redis container.
#
# Every assertion prints PASS or FAIL. The script exits 0 only if every
# assertion passed, and it always tears the Compose project down.
#
# This is a simulated request path, not an application: the origin is a shell
# variable and the cache, lock and index are real Redis commands.
set -u

cd "$(dirname "$0")" || exit 1

PROJECT="${COMPOSE_PROJECT_NAME:-l1-redis-cache-$$-$(date +%s)}"
COMPOSE="docker compose -p $PROJECT -f compose.yaml"
WORK="${TMPDIR:-/tmp}/l1-redis-cache-$PROJECT"
mkdir -p "$WORK" || exit 1

PASS=0
FAIL=0
STARTED=0

pass() { PASS=$((PASS + 1)); printf 'PASS %s\n' "$1"; }
fail() { FAIL=$((FAIL + 1)); printf 'FAIL %s\n' "$1"; }

check_eq() { # label expected actual
  if [ "$2" = "$3" ]; then
    pass "$1"
  else
    fail "$1 (expected [$2], got [$3])"
  fi
}

check_int_range() { # label min max actual
  case "$4" in
    ''|*[!0-9]*) fail "$1 (not a non-negative integer: [$4])"; return ;;
  esac
  if [ "$4" -ge "$2" ] && [ "$4" -le "$3" ]; then
    pass "$1 ($4 in $2..$3)"
  else
    fail "$1 ($4 outside $2..$3)"
  fi
}

cleanup() {
  if [ "$STARTED" = 1 ]; then
    $COMPOSE down -v --remove-orphans >/dev/null 2>&1 || true
    STARTED=0
  fi
}

on_exit() {
  rc=$?
  trap - EXIT INT TERM HUP
  cleanup
  if docker info >/dev/null 2>&1; then
    leftovers=""
    [ -z "$(docker ps -aq --filter "label=com.docker.compose.project=$PROJECT")" ] || leftovers="$leftovers containers"
    [ -z "$(docker network ls -q --filter "label=com.docker.compose.project=$PROJECT")" ] || leftovers="$leftovers networks"
    [ -z "$(docker volume ls -q --filter "label=com.docker.compose.project=$PROJECT")" ] || leftovers="$leftovers volumes"
    if [ -n "$leftovers" ]; then
      printf 'FAIL: teardown left behind:%s\n' "$leftovers" >&2
      [ "$rc" -eq 0 ] && rc=1
    fi
  else
    printf 'FAIL: Docker daemon unreachable during teardown\n' >&2
    [ "$rc" -eq 0 ] && rc=1
  fi
  rm -rf "$WORK"
  exit "$rc"
}
trap on_exit EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP

rcli() { $COMPOSE exec -T redis redis-cli "$@"; }

# --- start -----------------------------------------------------------------

STARTED=1
if up_output=$($COMPOSE up -d --wait redis 2>&1); then
  pass "compose brings Redis up healthy"
else
  printf '%s\n' "$up_output"
  fail "compose brings Redis up healthy"
  printf '\n%d passed, %d failed\n' "$PASS" "$FAIL"
  exit 1
fi

cid=$($COMPOSE ps -q redis)
check_eq "Redis answers PING" PONG "$(rcli PING)"

# --- container policy ------------------------------------------------------

if [ -n "$cid" ]; then
  check_eq "container is running" running "$(docker inspect -f '{{.State.Status}}' "$cid")"
  check_eq "healthcheck is healthy" healthy "$(docker inspect -f '{{.State.Health.Status}}' "$cid")"
  check_eq "runs as the non-root redis user" redis "$(docker inspect -f '{{.Config.User}}' "$cid")"
  runtime_uid=$(docker exec "$cid" id -u 2>/dev/null || echo unknown)
  if [ "$runtime_uid" != "0" ] && [ "$runtime_uid" != "unknown" ]; then
    pass "runtime uid is non-root ($runtime_uid)"
  else
    fail "runtime uid is non-root (got $runtime_uid)"
  fi
  check_eq "root filesystem is read-only" true "$(docker inspect -f '{{.HostConfig.ReadonlyRootfs}}' "$cid")"
  check_eq "all capabilities are dropped" '["ALL"]' "$(docker inspect -f '{{json .HostConfig.CapDrop}}' "$cid")"
  case "$(docker inspect -f '{{json .HostConfig.SecurityOpt}}' "$cid")" in
    *no-new-privileges*) pass "no-new-privileges is set" ;;
    *) fail "no-new-privileges is set" ;;
  esac
  check_int_range "memory limit is bounded" 1 268435456 "$(docker inspect -f '{{.HostConfig.Memory}}' "$cid")"
  check_int_range "PID limit is bounded" 1 128 "$(docker inspect -f '{{.HostConfig.PidsLimit}}' "$cid")"
  binds=$(docker inspect -f '{{json .HostConfig.Binds}}' "$cid")
  case "$binds" in
    null|'[]') pass "no host bind mounts" ;;
    *) fail "no host bind mounts (got $binds)" ;;
  esac
  ports=$(docker inspect -f '{{json .HostConfig.PortBindings}}' "$cid")
  case "$ports" in
    null|'{}') pass "no host port is published" ;;
    *) fail "no host port is published (got $ports)" ;;
  esac
  check_eq "no container mount entries" "[]" "$(docker inspect -f '{{json .Mounts}}' "$cid")"
  check_eq "the only tmpfs is /data" '{"/data":"rw,mode=1777,size=16m"}' "$(docker inspect -f '{{json .HostConfig.Tmpfs}}' "$cid")"
else
  fail "container id found"
fi

# --- server configuration --------------------------------------------------

check_eq "save is disabled" "" "$(rcli CONFIG GET save | sed -n '2p')"
check_eq "appendonly is disabled" no "$(rcli CONFIG GET appendonly | sed -n '2p')"
check_eq "maxmemory is set" 134217728 "$(rcli CONFIG GET maxmemory | sed -n '2p')"
check_eq "eviction policy is noeviction" noeviction "$(rcli CONFIG GET maxmemory-policy | sed -n '2p')"
if $COMPOSE exec -T redis sh -c 'test ! -e /data/dump.rdb && test ! -e /data/appendonlydir && test ! -e /data/appendonly.aof'; then
  pass "no persistence files exist"
else
  fail "no persistence files exist"
fi

# --- cache-aside: fill, hit, invalidate -------------------------------------

CACHE_TTL=60
ORIGIN=100

origin_read() { printf '%s' "$ORIGIN"; }

cache_read_through() { # product id
  _key="cache:product:$1"
  _cached=$(rcli GET "$_key")
  if [ -n "$_cached" ]; then
    printf '%s' "$_cached"
    return 0
  fi
  _value=$(origin_read "$1")
  rcli SET "$_key" "$_value" EX "$CACHE_TTL" >/dev/null
  printf '%s' "$_value"
}

update_product() { # product id new origin value: commit origin, then invalidate
  ORIGIN=$2
  rcli DEL "cache:product:$1" >/dev/null
}

rcli DEL cache:product:42 >/dev/null
ORIGIN=100
check_eq "fill: a miss loads the origin" 100 "$(cache_read_through 42)"
check_eq "fill: the cache is populated" 100 "$(rcli GET cache:product:42)"
check_int_range "fill: cache TTL is bounded" 1 60 "$(rcli TTL cache:product:42)"

ORIGIN=120
check_eq "hit: a cached read does not consult the origin" 100 "$(cache_read_through 42)"

update_product 42 120
check_eq "invalidate: the key is deleted after the origin update" "" "$(rcli GET cache:product:42)"
check_eq "invalidate: the next read is the new value" 120 "$(cache_read_through 42)"
check_int_range "invalidate: cache TTL stays bounded" 1 60 "$(rcli TTL cache:product:42)"

# --- stampede lease: exactly one winner, owner-only release ----------------

release_lock() { # key token
  rcli EVAL 'if redis.call("GET", KEYS[1]) == ARGV[1] then return redis.call("DEL", KEYS[1]) else return 0 end' 1 "$1" "$2"
}

acquire_lock() { rcli SET "$LOCK" "$1" NX EX 10; }
contend() {
  token=$1
  : >"$WORK/$token.ready"
  tries=0
  while [ "$(find "$WORK" -name '*.ready' | wc -l)" -lt 2 ]; do
    tries=$((tries + 1))
    [ "$tries" -lt 500 ] || return 1
    sleep 0.01
  done
  acquire_lock "$token" >"$WORK/$token"
}

LOCK="lock:product:42"
rcli DEL "$LOCK" >/dev/null
rcli CONFIG RESETSTAT >/dev/null
contend token-a &
pid_a=$!
contend token-b &
pid_b=$!
wait "$pid_a" 2>/dev/null || true
wait "$pid_b" 2>/dev/null || true
lock_stats=$(rcli INFO commandstats)
case "$lock_stats" in
  *cmdstat_set:calls=2*) pass "lock: both contenders issued SET" ;;
  *) fail "lock: expected two SET calls" ;;
esac
case "$lock_stats" in
  *cmdstat_get:*) fail "lock: a contender read the lock before writing" ;;
  *) pass "lock: no contender read the lock before writing" ;;
esac
winner_a=$(cat "$WORK/token-a")
winner_b=$(cat "$WORK/token-b")
winners=0
owner=""
other=""
if [ "$winner_a" = OK ]; then
  winners=$((winners + 1))
  owner=token-a
  other=token-b
fi
if [ "$winner_b" = OK ]; then
  winners=$((winners + 1))
  owner=token-b
  other=token-a
fi
check_eq "lock: exactly one contender wins SET NX" 1 "$winners"
check_eq "lock: the winner holds the lock" "$owner" "$(rcli GET "$LOCK")"
check_int_range "lock: lease TTL is bounded" 1 10 "$(rcli TTL "$LOCK")"
check_eq "lock: a non-owner cannot release" 0 "$(release_lock "$LOCK" "$other")"
check_eq "lock: a refused release leaves the lock" "$owner" "$(rcli GET "$LOCK")"
check_eq "lock: the owner releases" 1 "$(release_lock "$LOCK" "$owner")"
check_eq "lock: the lock is gone" "" "$(rcli GET "$LOCK")"
check_eq "lock: it can be reacquired after release" OK "$(rcli SET "$LOCK" token-c NX EX 10)"
rcli DEL "$LOCK" >/dev/null
acquisition=$(sed -n '/^acquire_lock()/,/^}/p' "$0")
case "$acquisition" in
  *'SET "$LOCK"'*'NX EX'*) pass "lock: acquisition is one atomic SET NX" ;;
  *) fail "lock: acquisition is not one atomic SET NX" ;;
esac
case "$acquisition" in
  *[Gg][Ee][Tt]*) fail "lock: acquisition reads before writing" ;;
  *) pass "lock: acquisition does not read before writing" ;;
esac

# --- Query Engine: index, TAG query, hostile TAG ---------------------------

tag_escape() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/[$}{|]/\\&/g'; }

rcli FT.DROPINDEX idx:products DD >/dev/null 2>&1 || true
check_eq "search: index created" OK "$(rcli FT.CREATE idx:products ON HASH PREFIX 1 product: SCHEMA tenant TAG price NUMERIC name TEXT 2>&1)"
rcli HSET product:1 tenant acme price 10 name Widget >/dev/null
rcli HSET product:2 tenant evil price 99 name Hostile >/dev/null
rcli HSET product:3 tenant acme price 20 name Gadget >/dev/null

i=0
count=$(rcli FT.SEARCH idx:products '*' NOCONTENT | head -n 1)
while [ "$count" != 3 ] && [ "$i" -lt 50 ]; do
  sleep 0.1
  count=$(rcli FT.SEARCH idx:products '*' NOCONTENT | head -n 1)
  i=$((i + 1))
done
check_eq "search: every document is indexed" 3 "$count"
check_eq "search: TAG filter" 2 "$(rcli FT.SEARCH idx:products '@tenant:{acme}' NOCONTENT | head -n 1)"
check_eq "search: TAG plus NUMERIC filter" 1 "$(rcli FT.SEARCH idx:products '@tenant:{acme} @price:[0 15]' NOCONTENT | head -n 1)"

hostile='acme|evil'
unescaped=$(rcli FT.SEARCH idx:products "@tenant:{$hostile}" NOCONTENT | head -n 1)
escaped=$(tag_escape "$hostile")
check_eq "search: hostile TAG broadens when interpolated raw (control)" 3 "$unescaped"
check_eq "search: hostile TAG does not broaden when escaped" 0 "$(rcli FT.SEARCH idx:products "@tenant:{$escaped}" NOCONTENT | head -n 1)"

# --- request path issues no KEYS or SCAN -----------------------------------

rcli CONFIG RESETSTAT >/dev/null
cache_read_through 42 >/dev/null
rcli SET lock:path token NX EX 5 >/dev/null
release_lock lock:path token >/dev/null
rcli FT.SEARCH idx:products '@tenant:{acme}' NOCONTENT >/dev/null
stats=$(rcli INFO commandstats)
case "$stats" in
  *cmdstat_keys:*) fail "request path issues no KEYS" ;;
  *) pass "request path issues no KEYS" ;;
esac
case "$stats" in
  *cmdstat_scan:*) fail "request path issues no SCAN" ;;
  *) pass "request path issues no SCAN" ;;
esac
case "$stats" in
  *cmdstat_FT.SEARCH:*) pass "request path really executed FT.SEARCH" ;;
  *) fail "request path really executed FT.SEARCH" ;;
esac

# --- teardown --------------------------------------------------------------

if $COMPOSE down -v --remove-orphans >/dev/null 2>&1; then
  pass "compose teardown succeeds"
else
  fail "compose teardown succeeds"
fi
STARTED=0
leftover_containers=$(docker ps -aq --filter "label=com.docker.compose.project=$PROJECT")
leftover_networks=$(docker network ls -q --filter "label=com.docker.compose.project=$PROJECT")
leftover_volumes=$(docker volume ls -q --filter "label=com.docker.compose.project=$PROJECT")
if [ -z "$leftover_containers" ] && [ -z "$leftover_networks" ] && [ -z "$leftover_volumes" ]; then
  pass "teardown leaves no container, network or volume"
else
  fail "teardown leftovers: containers=[$leftover_containers] networks=[$leftover_networks] volumes=[$leftover_volumes]"
fi

printf '\n%d passed, %d failed\n' "$PASS" "$FAIL"
[ "$FAIL" -eq 0 ]
