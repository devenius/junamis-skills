# Persistence and backup

## When to load this reference

Load when choosing RDB, AOF or both, setting an fsync and rewrite policy, scheduling off-host backups, recovering from a disk-full or truncated AOF, or running a restore drill. Also load when someone calls a snapshot "a backup" without a restore test.

## RDB versus AOF

| Property | RDB | AOF |
|---|---|---|
| What it stores | Point-in-time snapshot of the dataset | Append-only log of write commands, rewritten into a base plus increments |
| Typical loss on crash | Everything since the last save point | Up to `appendfsync` window, often about one second |
| Restore speed | Usually faster for a large dataset | Replay/rewrite cost; base file helps |
| Disk cost | Compact | Larger, plus rewrite headroom |
| Runtime cost | Fork and copy-on-write at each snapshot | Append I/O, fsync, fork during rewrite |
| Best use | Backups, faster restarts, coarse recovery | Smaller loss window, replayable history |
| Main risk | Long gap since last snapshot | fsync stalls, disk full, corrupted/truncated tail |

Redis can run both. On restart, if AOF is enabled, Redis uses it because it is normally more complete. Use RDB for backup/archival and AOF for the write window, then test both.

## RDB configuration

```text
save 3600 1 300 100 60 10000
dbfilename dump.rdb
dir /var/lib/redis
stop-writes-on-bgsave-error yes
rdbcompression yes
rdbchecksum yes
```

- `save <seconds> <changes>` snapshots when both thresholds are met; `save ""` disables automatic snapshots.
- `BGSAVE` forks and writes a temporary file, then renames it. `SAVE` blocks the server; use it only for emergencies or shutdown.
- `LASTSAVE` and `INFO persistence` report the last successful save, status and COW size. `stop-writes-on-bgsave-error yes` protects durability but turns a disk problem into an outage.
- Fork/COW raises RSS and latency. Measure `latest_fork_usec` and `rdb_last_cow_size`; schedule saves away from peak writes.

## AOF configuration

```text
appendonly yes
appendfilename "appendonly.aof"
appenddirname "appendonlydir"
appendfsync everysec
no-appendfsync-on-rewrite no
auto-aof-rewrite-percentage 100
auto-aof-rewrite-min-size 64mb
aof-load-truncated yes
aof-use-rdb-preamble yes
```

- `appendfsync everysec` loses roughly the last second, more on a stalled disk or failed fsync. `always` fsyncs every write batch and is much slower but uses group commit. `no` leaves flushing to the OS and is not a durability claim.
- Since Redis 7.0, AOF is multi-part: a base file, incremental files and a manifest under `appenddirname`. Copy the whole directory, not one file.
- `BGREWRITEAOF` compacts the log while the parent appends to a new incremental file; the manifest swap is atomic.
- `no-appendfsync-on-rewrite yes` avoids fsync contention but widens the loss window. `aof-load-truncated yes` discards an incomplete final command, not corruption in the middle.
- Hybrid persistence uses an RDB-format base plus AOF increments; keep `aof-use-rdb-preamble` consistent and verify the target can read it.

**Switching an existing RDB instance to AOF:** enable AOF on the live server first (`CONFIG SET appendonly yes`), wait for the initial rewrite to finish (`INFO persistence`: `aof_rewrite_in_progress` and `aof_rewrite_scheduled` are `0`, `aof_last_bgrewrite_status` is `ok`), then `CONFIG REWRITE` so the setting survives restart. Changing the config and restarting without this conversion can lose data.

## Loss-window statement

Write the window as a sentence with the mechanism and the failure:

- "RDB every 5 minutes with at least 100 changes: up to 5 minutes of writes lost on an unclean stop."
- "AOF everysec on the primary plus one replica: roughly the last second lost on a primary crash; more if fsync stalls; a failover can lose writes that had not reached the promoted replica."
- "AOF always plus `WAITAOF 1 1`: at most the in-flight batch lost locally and on one replica; still not a consensus guarantee."

A backup does not reduce the loss window between backups. Replication does not replace a backup. Say both.

## Backup methods

**RDB copy.** The RDB is immutable once produced and renamed atomically, so copying `dump.rdb` while the server runs is safe. Copy it off-host, encrypt it, record a checksum, and retain generations. Verify by loading, not by file size alone.

**AOF directory copy.** For multi-part AOF, disable automatic rewrites (`CONFIG SET auto-aof-rewrite-percentage 0`), confirm no rewrite is in progress, copy or hard-link the files in `appenddirname`, then restore the previous percentage. Copying during a rewrite can produce an inconsistent set. Hard links let you re-enable rewrites sooner.

**Redis 8.10+ `BACKUP` family.** A self-contained, restorable backup without stopping writes:

```text
BACKUP START
BACKUP LIST
BACKUP SEAL
BACKUP CLEANUP
BACKUP STATUS
BACKUP ABORT
```

`BACKUP START` produces a BASE snapshot; `BACKUP LIST` returns pinned file paths; `BACKUP SEAL` freezes the INCR and writes the manifest; copy the sealed files; `BACKUP CLEANUP` releases them. `backupdirname` is startup-only. Restore with:

```text
preload-file aof:/restore/appendonly.aof.manifest
```

`preload-file` loads only the named file or manifest and skips normal `appenddirname`/`dump.rdb` loading. It aborts if the target is missing or invalid.

`redis-cli --rdb backup.rdb` transfers an RDB over the replication protocol. Volume snapshots are acceptable only if crash-consistent and tested; an uncoordinated live snapshot can capture a torn state.

## Restore drill

Run this on a schedule into an isolated host, never against production:

1. **Identify the artifact.** Record source, backup time, RDB vs AOF/manifest, Redis version, modules and checksum. Confirm the job produced a new file.
2. **Stage a disposable instance.** Use a different port, separate `dir`, no external clients, same or newer Redis. For RDB, copy `dump.rdb`; for AOF, copy the whole `appendonlydir`; for a sealed backup, use `preload-file`.
3. **Check the files first.** Run `redis-check-rdb` or `redis-check-aof` on a copy. `--fix` truncates from the corruption point; never run it on the only copy.
4. **Load and observe.** Watch for truncation, checksum, module or version errors; confirm ready state and persistence status `ok`.
5. **Verify content.** Compare `DBSIZE` and `INFO keyspace` per database with the source at the backup point. Sample every type with `SCAN`/`TYPE`/read commands; check TTLs and `MEMORY USAGE` for representative big keys.
6. **Measure and record.** Record restore duration, dataset size, memory after load, errors and the operator; compare with the RTO. A restore slower than the RTO is a failed drill even if the data is intact. Destroy the disposable instance afterwards.

Also test the failure path: truncate the AOF tail on a copy, confirm `aof-load-truncated` behaviour, and confirm an older Redis rejects a newer RDB/AOF rather than silently misreading it.

## Version and module compatibility

- A newer Redis generally loads an older RDB/AOF; an older Redis may not load a newer format.
- From Redis 8, bundled modules follow the server version: "Redis X.Y requires modules of version X.Y". Record `INFO server` and `MODULE LIST` (name plus version) together, and do not treat a module version as independently upgradable. A Redis-compatible fork may ship a different module set.
- Module data types (JSON, search, time series, vector sets, probabilistic) require the module at restore time; a backup without it is incomplete. Managed services may omit, pin or rename modules, so check the provider's module list as well as the live server.
- Function libraries are stored with the dataset; verify `FUNCTION LIST` after restore.
- Restoring into a different major version is a migration, not a routine restore. Test commands, modules and clients.

## RDB/AOF portability across Redis and Valkey

An RDB file is an engine-specific serialization, not a portable dump. Redis and Valkey have diverged: secondary analyses checked against the source trees report that Redis 7.4+ writes an RDB that Valkey refuses, while Valkey 9 writes a `VALKEY080` RDB that Redis refuses. AOF is a command log, so replay fails on any command, module or argument the target does not implement.

- Do not prove a backup by restoring it into a different engine. A cross-engine restore is a migration: inventory commands and modules, pick a compatible target version, test on a disposable instance and keep a rollback.
- Check `MODULE LIST` and `FUNCTION LIST` on both sides, and compare the RDB/AOF version banners before copying data.
- The fork comparison (licence, maintenance, feature gaps) belongs to `redis-alternatives`; this reference covers only backup and restore portability.

These interoperability statements are secondary and version-specific; re-test with the exact engine and module versions before relying on them.

## Failure patterns

| Failure | Symptom | Recovery |
|---|---|---|
| Snapshot on the same disk | Host/disk loss takes the only copy | Copy off-host, verify checksums, retain generations. |
| AOF copy during rewrite | Restore fails or is missing files | Pause rewrites or use hard links; copy the whole manifest set. |
| Disk full | `aof_last_write_status:err`, write errors, failed BGSAVE | Free space, fix quota, verify persistence, decide whether to stop writes. |
| Truncated AOF tail | Startup warning about short read | Let `aof-load-truncated` discard the tail, or fix a copy with `redis-check-aof`. |
| Corrupt AOF middle | Startup aborts; `--fix` discards from that point | Restore from backup; do not accept massive silent loss. |
| `appendfsync no` called durable | Tens of seconds lost on power loss | Change the policy or state the real window. |
| Restore never tested | Backup exists but cannot load | Run the drill; fix version, module and file-set problems. |

## Sources

- Redis, *Redis persistence* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/
- Redis, *INFO*, *BGSAVE*, *BGREWRITEAOF*, *LASTSAVE*, *BACKUP START/LIST/SEAL/CLEANUP* and *CONFIG SET* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/
- Redis, *Redis replication* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/replication/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases
- Redis, *Module lifecycle* (Redis 8 bundled modules follow the server version) — https://redis.io/docs/latest/operate/oss_and_stack/stack-with-enterprise/modules-lifecycle/ — accessed 2026-12-09.
- RDB interoperability, secondary analyses checked against source trees: https://cloud.layerbase.com/blog/redis-vs-valkey and https://www.ajayk.sh/blog/redis-vs-valkey-2026 — accessed 2026-12-09. Re-test before migrating.

Version note: multi-part AOF is 7.0+; the `BACKUP` family and `preload-file` are 8.10+. Managed services often replace file-level backup with a provider snapshot; use the provider restore procedure and test it the same way.
