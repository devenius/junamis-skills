# Host observability runbook

Scope: the local stand-in for the host fleet (Netdata, PostgreSQL, Redis).
Owner: on-call platform engineer. Dashboard: `http://127.0.0.1:19999` through
the authenticated proxy. Credentials are in the team password manager.

Command labels: `[READ-ONLY]` can be repeated safely; `[REVERSIBLE]` has a
rollback; `[DESTRUCTIVE]` needs the pre-state captured and the named rollback.

---

## 1. Disk space (`host_disk_usage`)

### Symptom

The disk alarm is warning or critical, or writes fail with `No space left on
device`.

### Check

```bash
# [READ-ONLY]
df -h
du -x -h --max-depth=1 /var 2>/dev/null | sort -h | tail -10
lsof +L1 2>/dev/null | head -20
```

Expected: every filesystem below 80% used and no large deleted-open file.

### Safe action

1. `[READ-ONLY]` Identify the filesystem and its largest owners.
2. `[DESTRUCTIVE]` Only after the owner is known, remove rotated logs older
   than the retention policy inside the allowlisted log directories. Capture
   `du` output first. Never run a broad recursive delete.
3. `[REVERSIBLE]` For a deleted-open file, truncate it through
   `/proc/<pid>/fd/<fd>` after confirming the holder, or restart the holder.

Rollback: deleted logs cannot be restored; the captured `du` output and the
log copies on the log host are the recovery path.

### Escalation

Page the storage owner if usage stays above 90% after cleanup or the
filesystem is read-only. Include `df -h`, `df -i` and `lsof +L1`.

### Evidence

`df -h`, `df -i`, top-10 `du`, `lsof +L1`, the alarm start time and the exact
commands run.

---

## 2. Inode exhaustion (`host_inode_usage`)

### Symptom

The inode alarm is warning or critical even though `df -h` shows free space.

### Check

```bash
# [READ-ONLY]
df -i
find /var -xdev -type d -printf '%p\n' 2>/dev/null | head -20
```

Expected: inode usage below 85%, no directory with millions of tiny files.

### Safe action

1. `[READ-ONLY]` Find the directory holding the small files.
2. `[REVERSIBLE]` Rotate or archive the owning service's files, or move them to
   the archive host with its checksum.
3. `[DESTRUCTIVE]` Delete only files older than the retention policy after the
   owner confirms; capture the file list first.

Rollback: restore from the archive copy; deleted files without a copy are lost.

### Escalation

Page the owning service team if the count keeps growing or the owner is
unknown.

### Evidence

`df -i` before and after, the top directories and the archive location.

---

## 3. PostgreSQL connections (`pg_connection_pressure`)

### Symptom

Connection utilization is warning or critical; the application may be
exhausting its pool.

### Check

```bash
# [READ-ONLY]
docker compose exec postgres psql -U app -d app -c \
  "select count(*), current_setting('max_connections') from pg_stat_activity;"
docker compose exec postgres psql -U app -d app -c \
  "select pid, usename, state, now() - query_start as age, left(query, 80)
     from pg_stat_activity where state <> 'idle' order by age desc limit 10;"
```

Expected: usage well below `max_connections`, no stuck statements.

### Safe action

1. `[READ-ONLY]` Distinguish a retry storm, a leaked pool and one bad query.
2. `[REVERSIBLE]` Restart the offending application worker after recording
   why; do not restart PostgreSQL for connection pressure.
3. `[REVERSIBLE]` For one confirmed runaway query, record its PID and text and
   run `select pg_cancel_backend(<pid>);`.

Rollback: the caller retries a cancelled query; record whether it treats the
cancellation as a failure.

### Escalation

Page the database owner if connections stay above 90% after a worker restart
or a cancel.

### Evidence

The `pg_stat_activity` rows, what was restarted or cancelled, and the count
before and after.

---

## 4. PostgreSQL long-running query (`pg_slow_query`)

### Symptom

A statement has been running longer than two minutes, or a migration is
blocking other work.

### Check

```bash
# [READ-ONLY]
docker compose exec postgres psql -U app -d app -c \
  "select pid, pg_blocking_pids(pid) as blockers, now() - query_start as age, left(query, 120)
     from pg_stat_activity where state <> 'idle' order by age desc limit 10;"
```

Expected: no statement older than a maintenance job and no blocking chain.

### Safe action

1. `[READ-ONLY]` Decide whether it is a migration, a report or a runaway.
2. `[REVERSIBLE]` For a runaway statement, record PID and query text and run
   `select pg_cancel_backend(<pid>);`.
3. For a migration, pause it through its owner instead of killing the backend.

Rollback: a cancelled migration must be checked for partial DDL before rerun.

### Escalation

Page the database owner for a blocking chain that does not clear in five
minutes or for replication-related statements.

### Evidence

PID, user, age, query prefix, blockers and the cancel result.

---

## 5. Redis memory (`redis_memory_pressure`)

### Symptom

Redis memory is above the threshold and the process may start evicting.

### Check

```bash
# [READ-ONLY]
docker compose exec redis redis-cli INFO memory
docker compose exec redis redis-cli MEMORY STATS | head -20
docker compose exec redis redis-cli --bigkeys
```

Expected: `used_memory` below `maxmemory` and no single dominating key.

### Safe action

1. `[READ-ONLY]` Confirm whether growth is cache working set, a leak or a hot
   key.
2. `[REVERSIBLE]` Delete the offending cache namespace with a bounded scan;
   never `FLUSHALL`.
3. `[REVERSIBLE]` With the capacity owner's approval, raise `maxmemory` in a
   maintenance window and record the budget change.

Rollback: the cache repopulates from its origin; deleting non-cache keys has no
rollback and needs approval.

### Escalation

Page the database owner if memory stays high after cache cleanup or Redis is a
primary store.

### Evidence

`INFO memory`, `MEMORY STATS`, the deleted key pattern and count, and the
capacity decision.

---

## 6. Redis evictions (`redis_key_evictions`)

### Symptom

Keys are being evicted; the working set no longer fits or a TTL policy is
wrong.

### Check

```bash
# [READ-ONLY]
docker compose exec redis redis-cli INFO stats | grep -E 'evicted_keys|expired_keys'
docker compose exec redis redis-cli CONFIG GET maxmemory-policy
```

Expected: `evicted_keys` flat and a deliberate eviction policy.

### Safe action

1. `[READ-ONLY]` Identify whether the cause is growth, a missing TTL or a
   misconfigured policy.
2. `[REVERSIBLE]` Fix the TTL or delete the cache namespace as in section 5.
3. `[REVERSIBLE]` Change the eviction policy only with the owner's approval and
   record the old value.

Rollback: restore the previous policy with `CONFIG SET`; evicted keys are gone.

### Escalation

Page the database owner if evictions continue after the policy and TTL fixes.

### Evidence

`INFO stats`, the policy before and after, and what was deleted.

---

## 7. Host load (`host_load_15m`)

### Symptom

The load alarm is warning or critical: runnable or uninterruptible work
exceeds the host.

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
3. `[REVERSIBLE]` If database work is the cause, follow sections 3 and 4.

4. `docker compose down -v` if the host is unresponsive.

Rollback: `docker compose start <service>`.

### Escalation

Page the capacity owner if load stays high with no obvious consumer.

### Evidence

`uptime`, `vmstat`, `docker stats`, and what was stopped.

---

## Retention

Metrics: 30 days on tier 0. Logs: Docker rotation and the 7-day constraint are
explained in [CAPACITY.md](CAPACITY.md). Change procedure: edit, run
`pnpm check` and `pnpm test:alerts`, run `docker compose config`, then
`docker compose up -d`. Rollback with the previous revision from git.
