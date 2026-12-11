#!/bin/sh
# L1-F: PostgreSQL migration rollback and concurrent uniqueness.
#
# Starts a disposable postgres:17-alpine container with Docker Compose, applies
# a migration that fails halfway (transactional DDL rollback), then checks
# constraints, a concurrent unique-key race and an EXPLAIN index path.
#
# Security posture: no host port, no host mount (tmpfs data), no Docker socket,
# cap_drop ALL, no-new-privileges, memory/CPU/PID limits, synthetic data only.
# Teardown runs on every exit path and asserts no container/network/volume left.

set -eu
cd "$(dirname "$0")" || exit 1

IMAGE='postgres:17-alpine@sha256:cc4e2396139bef278ab10859a6c70354cdf388d845381a01ca0aadce12f104c0'
PGUSER='fixture'
PGDATABASE='fixture'
PROJECT="l1-pg-$(date +%s)-$$"

tmp=$(mktemp -d "${TMPDIR:-/tmp}/l1-pg.XXXXXX")

compose() { docker compose -p "$PROJECT" -f compose.yaml "$@"; }
psql_exec() { compose exec -T db psql -U "$PGUSER" -d "$PGDATABASE" -v ON_ERROR_STOP=1 "$@"; }
sql() { psql_exec -tAc "$1"; }
fail() { echo "FAIL: $*" >&2; exit 1; }

teardown() {
  rc=$?
  trap - EXIT HUP INT TERM
  if [ "${started:-0}" = 1 ]; then
    compose down -v --remove-orphans >/dev/null 2>&1 || true
    if ! docker info >/dev/null 2>&1; then
      echo 'FAIL: the docker daemon is unreachable during teardown; cleanup cannot be asserted' >&2
      rc=1
    else
      leftovers=''
      if [ -n "$(docker ps -aq --filter "label=com.docker.compose.project=$PROJECT" 2>/dev/null)" ]; then leftovers="$leftovers container"; fi
      if [ -n "$(docker network ls -q --filter "label=com.docker.compose.project=$PROJECT" 2>/dev/null)" ]; then leftovers="$leftovers network"; fi
      if [ -n "$(docker volume ls -q --filter "label=com.docker.compose.project=$PROJECT" 2>/dev/null)" ]; then leftovers="$leftovers volume"; fi
      if [ -n "$leftovers" ]; then
        echo "FAIL: teardown left behind:$leftovers (project $PROJECT)" >&2
        rc=1
      else
        echo "PASS: teardown left no container, network or volume for project $PROJECT"
      fi
    fi
  else
    echo 'note: the stack was never started; nothing to tear down'
  fi
  rm -rf "$tmp"
  exit "$rc"
}
trap teardown EXIT HUP INT TERM

if [ -n "$(docker ps -aq --filter "label=com.docker.compose.project=$PROJECT")" ] || [ -n "$(docker network ls -q --filter "label=com.docker.compose.project=$PROJECT")" ]; then
  fail "project name $PROJECT is already in use"
else
  echo "PASS: project name $PROJECT is unique to this run"
fi

if docker image inspect "$IMAGE" >/dev/null 2>&1; then
  echo 'PASS: pinned image is already present (no pull needed)'
else
  echo "image absent: pulling $IMAGE (manifest network: install-only)"
  docker pull "$IMAGE"
fi

compose config --quiet
echo 'PASS: compose model is valid'

started=1
compose up -d --wait db
echo 'PASS: db service is healthy'

# --- migrations -----------------------------------------------------------
psql_exec -f - < migrations/001_init.sql >/dev/null
[ "$(sql 'SELECT version FROM schema_version WHERE id = 1')" = '1' ] || fail '001_init did not record schema_version=1'
echo 'PASS: 001_init applied and schema_version=1'

tenant_columns() {
  sql "SELECT string_agg(column_name, ',' ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'tenants'"
}
membership_columns() {
  sql "SELECT string_agg(column_name, ',' ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'memberships'"
}
tenants_before=$(tenant_columns)
memberships_before=$(membership_columns)
[ "$tenants_before" = 'id,slug,name,status,created_at' ] || fail "unexpected tenants columns before the failed migration: $tenants_before"
[ "$memberships_before" = 'tenant_id,user_id,role,status,created_at' ] || fail "unexpected memberships columns before the failed migration: $memberships_before"

if psql_exec -f - < migrations/002_add_tenant.sql >"$tmp/002_add_tenant.log" 2>&1; then
  fail '002_add_tenant committed but it was expected to fail'
fi
grep -q 'duplicate key value violates unique constraint "memberships_pkey"' "$tmp/002_add_tenant.log" || {
  cat "$tmp/002_add_tenant.log" >&2
  fail '002_add_tenant failed for an unexpected reason'
}
echo 'PASS: 002_add_tenant failed on the duplicate membership key'

# --- rollback assertions --------------------------------------------------
[ "$(sql 'SELECT version FROM schema_version WHERE id = 1')" = '1' ] || fail 'schema_version changed despite the failed migration'
[ "$(sql 'SELECT count(*) FROM tenants')" = '0' ] || fail 'tenants inserted by the failed migration survived'
[ "$(sql 'SELECT count(*) FROM memberships')" = '0' ] || fail 'memberships inserted by the failed migration survived'
[ "$(sql "SELECT to_regclass('public.tenant_settings') IS NULL")" = 't' ] || fail 'tenant_settings was created despite the failed migration'
[ "$(sql "SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'tenants' AND column_name = 'plan'")" = '0' ] || fail 'tenants.plan was added despite the failed migration'
[ "$(tenant_columns)" = "$tenants_before" ] || fail 'tenants columns changed despite the failed migration'
[ "$(membership_columns)" = "$memberships_before" ] || fail 'memberships columns changed despite the failed migration'
echo 'PASS: the failed migration rolled back completely (version, rows, table, columns)'

# --- constraint enforcement ----------------------------------------------
psql_exec -c "INSERT INTO tenants (slug, name, status) VALUES ('acme', 'Acme', 'active'), ('globex', 'Globex', 'suspended')" >/dev/null
psql_exec -c "INSERT INTO memberships (tenant_id, user_id, role) SELECT id, 7, 'owner' FROM tenants WHERE slug = 'acme'" >/dev/null
echo 'PASS: seeded tenants and memberships'

expect_reject() {
  desc=$1
  pattern=$2
  query=$3
  if psql_exec -c "$query" >"$tmp/reject.log" 2>&1; then
    fail "$desc: the statement was accepted"
  fi
  grep -q "$pattern" "$tmp/reject.log" || {
    cat "$tmp/reject.log" >&2
    fail "$desc: rejected for the wrong reason"
  }
  echo "PASS: $desc is rejected ($pattern)"
}

expect_reject 'a membership without its tenant' 'memberships_tenant_id_fkey' \
  "INSERT INTO memberships (tenant_id, user_id, role) VALUES (999999, 1, 'member')"
expect_reject 'a duplicate tenant slug' 'tenants_slug_key' \
  "INSERT INTO tenants (slug, name) VALUES ('acme', 'Acme again')"
expect_reject 'a duplicate membership key' 'memberships_pkey' \
  "INSERT INTO memberships (tenant_id, user_id, role) SELECT id, 7, 'member' FROM tenants WHERE slug = 'acme'"
expect_reject 'an invalid membership role' 'memberships_role_check' \
  "INSERT INTO memberships (tenant_id, user_id, role) SELECT id, 8, 'superuser' FROM tenants WHERE slug = 'acme'"

# --- concurrent unique-key race ------------------------------------------
# Both sessions insert the same slug, hold the transaction for a second, then
# commit. The unique index makes exactly one of them win.
race_insert() {
  psql_exec \
    -c 'BEGIN' \
    -c "INSERT INTO tenants (slug, name) VALUES ('race-tenant', 'Race')" \
    -c 'SELECT pg_sleep(2)' \
    -c 'COMMIT'
}
set +e
start_a=$(date +%s%N)
race_insert >"$tmp/race-a.log" 2>&1 &
pid_a=$!
sleep 0.3
start_b=$(date +%s%N)
race_insert >"$tmp/race-b.log" 2>&1 &
pid_b=$!
wait "$pid_b"; rc_b=$?; end_b=$(date +%s%N)
wait "$pid_a"; rc_a=$?; end_a=$(date +%s%N)
set -e
[ "$rc_a" -eq 0 ] || [ "$rc_b" -eq 0 ] || fail 'both racing inserts failed'
[ "$rc_a" -ne 0 ] || [ "$rc_b" -ne 0 ] || fail 'both racing inserts succeeded'
if [ "$rc_b" -ne 0 ]; then
  loser_ms=$(( (end_b - start_b) / 1000000 ))
else
  loser_ms=$(( (end_a - start_a) / 1000000 ))
fi
[ "$(sql "SELECT count(*) FROM tenants WHERE slug = 'race-tenant'")" = '1' ] || fail 'the race did not leave exactly one tenant row'
grep -h 'tenants_slug_key' "$tmp/race-a.log" "$tmp/race-b.log" >/dev/null 2>&1 || fail 'the losing insert did not fail on the unique constraint'
[ "$loser_ms" -ge 1000 ] || fail "the sessions did not overlap: the loser returned in ${loser_ms}ms"
echo "PASS: overlapping inserts of one slug leave exactly one row (loser blocked ${loser_ms}ms, exit codes $rc_a/$rc_b)"

# --- EXPLAIN uses the tenant/status index ---------------------------------
psql_exec -c "INSERT INTO tenants (slug, name) SELECT 'tenant-' || g, 'Tenant ' || g FROM generate_series(1, 25) g" >/dev/null
psql_exec -c "WITH t AS (SELECT id, row_number() OVER (ORDER BY id) - 1 AS rn FROM tenants)
  INSERT INTO tenant_events (tenant_id, status, payload)
  SELECT t.id, (ARRAY['pending','delivered','failed'])[1 + (g % 3)], jsonb_build_object('n', g)
  FROM generate_series(1, 5000) g JOIN t ON t.rn = g % 25" >/dev/null
psql_exec -c 'ANALYZE tenant_events' >/dev/null
target=$(sql 'SELECT id FROM tenants ORDER BY id LIMIT 1')
plan=$(sql "EXPLAIN (COSTS OFF) SELECT count(*) FROM tenant_events WHERE tenant_id = $target AND status = 'failed'")
printf '%s\n' "$plan"
printf '%s\n' "$plan" | grep -q 'tenant_events_tenant_status_idx' || fail 'the tenant/status index was not used by the plan'
echo 'PASS: EXPLAIN uses tenant_events_tenant_status_idx for the tenant/status predicate'
