# Host observability runbook

Owner: on-call platform engineer. Dashboard: `http://127.0.0.1:19999`
(authenticated proxy). Credentials are in the team password manager.

Labels: `[READ-ONLY]` can be repeated; `[REVERSIBLE]` has a rollback;
`[DESTRUCTIVE]` needs the pre-state captured first.

## 1. Disk space and inodes (`disk_space_low`, `disk_inodes_low`)

### Symptom

The disk or inode alarm is warning/critical, or writes fail with `No space
left on device`.

### Check

```bash
# [READ-ONLY]
df -h
df -i
du -x -h --max-depth=1 /var 2>/dev/null | sort -h | tail -10
lsof +L1 2>/dev/null | head -20
```

Expected: filesystems below 80% used, inode usage below 85%, no large
deleted-open file.

### Safe action

1. `[READ-ONLY]` Identify the filesystem and the largest owners.
2. `[DESTRUCTIVE]` Only after the owner is known, remove rotated logs older
   than the retention policy inside the allowlisted directories. Capture `du`
   first. Never delete a broad path.
3. `[REVERSIBLE]` For a deleted-open file, truncate it through
   `/proc/<pid>/fd/<fd>` after confirming the holder, or restart the holder.

Rollback: deleted logs are gone; the captured `du` output and the log copies on
the log host are the recovery path.

### Escalation

Page the storage owner if usage stays above 90% after cleanup or the
filesystem is read-only. Attach `df -h`, `df -i` and `lsof +L1`.

### Evidence

`df -h`, `df -i`, top-10 `du`, `lsof +L1`, alarm start time and the commands
run.

## 2. PostgreSQL (`pg_conn_saturation`, `pg_query_age`)

### Symptom

Connections are near the limit, or a statement has been running for more than
two minutes.

### Check

```bash
# [READ-ONLY]
docker compose exec postgres psql -U app -d app -c \
  "select count(*), current_setting('max_connections') from pg_stat_activity;"
docker compose exec postgres psql -U app -d app -c \
  "select pid, pg_blocking_pids(pid) as blockers, now() - query_start as age, left(query, 100)
     from pg_stat_activity where state <> 'idle' order by age desc limit 10;"
```

Expected: usage well below `max_connections`, no old statement, no blocking
chain.

### Safe action

1. `[READ-ONLY]` Decide whether it is a retry storm, a leaked pool, a migration
   or one runaway query.
2. `[REVERSIBLE]` Restart the offending application worker, not PostgreSQL.
3. `[REVERSIBLE]` For one confirmed runaway query, record PID and text and run
   `select pg_cancel_backend(<pid>);`.

Rollback: the caller retries a cancelled query; note whether it treats the
cancel as a failure.

### Escalation

Page the database owner for a blocking chain older than five minutes or for
replication statements.

### Evidence

`pg_stat_activity` rows, blockers, what was cancelled or restarted, and the
connection count before and after.

## 3. Redis (`redis_mem_saturation`, `redis_evictions_rate`)

### Symptom

Memory is above the threshold, or keys are being evicted.

### Check

```bash
# [READ-ONLY]
docker compose exec redis redis-cli INFO memory
docker compose exec redis redis-cli INFO stats | grep -E 'evicted_keys|expired_keys'
docker compose exec redis redis-cli --bigkeys
```

Expected: `used_memory` below `maxmemory`, `evicted_keys` flat, no dominating
key.

### Safe action

1. `[READ-ONLY]` Decide whether the cause is working-set growth, a leak, a
   missing TTL or a hot key.
2. `[REVERSIBLE]` Delete the offending cache namespace with a bounded scan;
   never `FLUSHALL`.
3. `[REVERSIBLE]` With the capacity owner's approval, raise `maxmemory` or
   change the eviction policy in a maintenance window and record the old
   value.

Rollback: caches repopulate from their origin; restore a changed policy with
`CONFIG SET`; evicted keys are gone.

### Escalation

Page the database owner if evictions continue after the TTL and policy fixes,
or if Redis is a primary store.

### Evidence

`INFO memory`, `INFO stats`, the policy before and after, and the deleted key
pattern and count.

## 4. Host load (`load_pressure`)

### Symptom

The load alarm is warning/critical: runnable or uninterruptible work exceeds
the host.

### Check

```bash
# [READ-ONLY]
uptime
vmstat 1 5
docker stats --no-stream
ps -eo pid,comm,pcpu,pmem,state --sort=-pcpu | head -10
```

Expected: load near the CPU count, low `wa`, no container saturating a core.

### Safe action

1. `[READ-ONLY]` Separate CPU load from I/O wait.
2. `[REVERSIBLE]` Stop a noisy non-critical container and record it.
3. `[REVERSIBLE]` If database work is the cause, follow section 2.

Rollback: `docker compose start <service>`.

### Escalation

Page the capacity owner if load stays high with no obvious consumer.

### Evidence

`uptime`, `vmstat`, `docker stats`, and what was stopped.

## 5. Dashboard unavailable

### Symptom

`http://127.0.0.1:19999` refuses connections or returns an unexpected 401.

### Check

```bash
# [READ-ONLY]
docker compose ps
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:19999/
docker compose logs --tail=100 netdata proxy
```

Expected: both containers running and HTTP 401 without credentials.

### Safe action

`[REVERSIBLE]` Restart only the failed service:
`docker compose restart netdata` (or `proxy`). Do not recreate volumes.

Rollback: the previous revision is in git; `docker compose up -d` with it.

### Escalation

Page the platform owner if the service does not return after one restart.

### Evidence

Container status, HTTP status before and after, and the failing log lines.

## Retention

Metrics: 30 days on tier 0. Logs: bounded Docker rotation; the 7-day
constraint and disk budget are in [CAPACITY.md](CAPACITY.md). Change
procedure: edit, run `pnpm check` and `pnpm test:alerts`, `docker compose
config`, then `docker compose up -d`.
