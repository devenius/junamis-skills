# Host observability runbook

**Scope:** the local stand-in for the 8 app hosts, 2 PostgreSQL and 2 Redis
servers, monitored by Netdata. **Owner:** platform on-call (`sysadmin` for host
alarms, `dba` for database alarms). **Version:** 1.0, reviewed 2026-12-10.
**Access:** shell on the host, membership in the `sysadmin`/`dba` notification
roles, and the local Netdata dashboard through the authenticated proxy at
`http://127.0.0.1:19999`. Credentials live in the team password manager; they
are never in this repository.

Every command is labelled:

- `[READ-ONLY]` observes state and can be repeated.
- `[REVERSIBLE]` changes state and has a tested rollback.
- `[DESTRUCTIVE]` needs a captured pre-state, explicit confirmation and the
  named rollback before it runs.

If a check does not match its expected output, stop and escalate instead of
continuing.

---

## 1. Disk space or inode pressure (`disk_space_usage`, `disk_inode_usage`)

### Symptom

Netdata shows the disk or inode alarm in warning/critical, or writes start
failing with `No space left on device`.

### Check

```bash
# [READ-ONLY] capacity and inode headroom
df -h
df -i

# [READ-ONLY] largest directories on the data filesystem
du -x -h --max-depth=1 /var 2>/dev/null | sort -h | tail -10

# [READ-ONLY] deleted files still held open
lsof +L1 2>/dev/null | head -20
```

Expected healthy output: every filesystem below 80% used and inode usage
below 85%, with no large `(deleted)` file.

### Safe action

1. `[READ-ONLY]` Confirm which filesystem is full and what owns the space.
2. `[DESTRUCTIVE]` Only after the owner is known: remove rotated logs older
   than the retention policy inside the allowlisted directories, for example
   `/var/log/host-observability/` and Docker's rotated `*-json.log` files older
   than seven days. Never run `rm -rf /var/log/*`. Capture `du` output first.
3. `[REVERSIBLE]` If a deleted file is held open, restart the holder (or
   truncate the file with `: > /proc/<pid>/fd/<fd>` after confirming the
   process) instead of deleting it again.
4. `[REVERSIBLE]` If Docker images are the owner, `docker image prune` (not
   `-a`) and record the reclaimed bytes.

Rollback: there is no rollback for deleted logs; the pre-state `du` output and
the retained copies on the log host are the recovery path.

### Escalation

Page the storage owner if usage stays above 90% after cleanup, if the filesystem
is read-only, or if the holder cannot be restarted safely. Include the `df -h`,
`df -i` and `lsof +L1` output.

### Evidence

`df -h`, `df -i`, `du` top-10, `lsof +L1`, the alarm name and the time it
started, and the exact deletion/restart commands run.

---

## 2. PostgreSQL connections or long-running query (`postgres_connections_high`, `postgres_long_query`)

### Symptom

The PostgreSQL connections alarm is warning/critical, or a query has been
running for more than two minutes.

### Check

```bash
# [READ-ONLY] connection usage against max_connections
docker compose exec postgres psql -U app -d app -c \
  "select count(*) as used, current_setting('max_connections')::int as max from pg_stat_activity;"

# [READ-ONLY] oldest statements, excluding this query
docker compose exec postgres psql -U app -d app -c \
  "select pid, usename, state, now() - query_start as age, left(query, 80) as query
     from pg_stat_activity
    where state <> 'idle' and pid <> pg_backend_pid()
    order by age desc limit 10;"

# [READ-ONLY] blocking chains
docker compose exec postgres psql -U app -d app -c \
  "select pid, pg_blocking_pids(pid) as blockers from pg_stat_activity where cardinality(pg_blocking_pids(pid)) > 0;"
```

Expected healthy output: usage well below `max_connections`, no statement older
than a maintenance job, no blockers.

### Safe action

1. `[READ-ONLY]` Identify whether the load is a retry storm, a leaked pool, or
   one bad query.
2. `[REVERSIBLE]` For one confirmed runaway query, after recording the PID and
   query text: `select pg_cancel_backend(<pid>);`. Do not use
   `pg_terminate_backend` on replication, autovacuum or a migration without the
   migration owner's approval.
3. `[REVERSIBLE]` If the application pool is exhausted, restart the offending
   application worker (not PostgreSQL) and confirm the pool recovers.
4. If a migration is the holder, pause it through its owner rather than
   killing the backend.

Rollback: a cancelled query must be retried by its caller; record whether the
caller treats cancellation as a failure.

### Escalation

Page the database owner for blocking chains that do not clear in five minutes,
for replication-related statements, or when connections stay above 90% after a
cancel.

### Evidence

`pg_stat_activity` rows (PID, user, state, age, query prefix), blocker output,
what was cancelled, and the connection count before and after.

---

## 3. Redis memory pressure or evictions (`redis_memory_high`, `redis_evictions`)

### Symptom

Redis memory is above the threshold or keys are being evicted, which means the
working set no longer fits.

### Check

```bash
# [READ-ONLY] memory and eviction counters
docker compose exec redis redis-cli INFO memory
docker compose exec redis redis-cli INFO stats | grep -E 'evicted_keys|expired_keys'
docker compose exec redis redis-cli MEMORY STATS | head -20

# [READ-ONLY] top keys by size (sampled; safe on a small instance)
docker compose exec redis redis-cli --bigkeys
```

Expected healthy output: `used_memory` below `maxmemory`, `evicted_keys` flat,
and no single key dominating memory.

### Safe action

1. `[READ-ONLY]` Confirm whether the growth is a cache working set, a leak, or a
   single hot key.
2. `[REVERSIBLE]` Delete the offending cache keys by namespace (never
   `FLUSHALL`): `redis-cli --scan --pattern 'cache:catalog:*' | xargs -r redis-cli DEL`.
3. `[REVERSIBLE]` Only with the capacity owner's approval, raise `maxmemory` in
   a maintenance window and record the disk/memory budget change.
4. Do not raise `maxmemory` above the host's available memory minus the
   PostgreSQL and Netdata budgets.

Rollback: the cache repopulates from its origin; deleting non-cache keys has no
rollback and requires approval.

### Escalation

Page the database owner if evictions continue after cache cleanup, if Redis is
used as a primary store, or if latency rises with memory.

### Evidence

`INFO memory`, `INFO stats`, `MEMORY STATS`, the deleted key pattern and count,
and the capacity decision.

---

## 4. Host load (`host_load_average`)

### Symptom

The load alarm is warning/critical: runnable or uninterruptible work exceeds
the host's capacity.

### Check

```bash
# [READ-ONLY] load and runnable processes
uptime
vmstat 1 5

# [READ-ONLY] container resource consumers
docker stats --no-stream

# [READ-ONLY] top CPU and I/O wait processes
ps -eo pid,comm,pcpu,pmem,state --sort=-pcpu | head -10
```

Expected healthy output: load near or below the CPU count, low `wa`, and no
single container saturating a core.

### Safe action

1. `[READ-ONLY]` Distinguish CPU load from I/O wait (`wa` in `vmstat`).
2. `[REVERSIBLE]` Stop a noisy non-critical container (`docker compose stop
   <service>`), never PostgreSQL or Redis, and record what was stopped.
3. `[REVERSIBLE]` If swap thrash is visible, lower a non-critical workload's
   memory limit and restart it.
4. If the load comes from the database, follow section 2 instead.

Rollback: `docker compose start <service>`.

### Escalation

Page the capacity owner if load stays high with no single obvious consumer, or
if latency alerts accompany it.

### Evidence

`uptime`, `vmstat` output, `docker stats`, and what was stopped or restarted.

---

## 5. Netdata dashboard is unavailable

### Symptom

`http://127.0.0.1:19999` refuses connections or returns 401 unexpectedly.

### Check

```bash
# [READ-ONLY] proxy and agent state
docker compose ps
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:19999/
docker compose logs --tail=100 netdata proxy
```

Expected: both containers running, HTTP 401 without credentials (the proxy is
up), and no collector or stream errors in the logs.

### Safe action

`[REVERSIBLE]` Restart only Netdata: `docker compose restart netdata`. The
proxy and databases do not need a restart. If the proxy is down, restart the
proxy. Do not recreate volumes.

Rollback: the previous configuration is in git; `docker compose up -d` with the
last good revision.

### Escalation

Page the platform owner if Netdata does not come back after one restart or if
the data directory shows corruption.

### Evidence

Container status, HTTP status before/after, the log lines that show the
collector or stream failure, and the image digest in use.

---

## Retention and change procedure

- Metrics: tier 0 keeps 30 days (2 GiB cap), tier 1 90 days (1 GiB cap). See
  [CAPACITY.md](CAPACITY.md).
- Logs: Docker `json-file` is capped at 7 × 20 MB per container; the capacity
  note explains what that means for seven-day retention.
- `[REVERSIBLE]` Configuration change: edit, run `pnpm check` and
  `pnpm test:alerts`, `docker compose config`, then `docker compose up -d`.
  Record the change and the alarm-test output.
- `[REVERSIBLE]` Rollback: `git checkout <previous-revision> -- . && docker
  compose up -d`.
