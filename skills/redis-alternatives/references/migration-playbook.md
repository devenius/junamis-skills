# Migration playbook: moving between Redis-protocol engines

## When to load this reference

Load when the engine decision is made and you need an executable cutover with a rollback story. It assumes [compatibility boundaries](compatibility-boundaries.md) have been tested; it does not repeat them.

## Preconditions

Do not schedule a cutover until:

- the dependency inventory (commands, modules, clients, operational scripts) is complete;
- the candidate has restored a production-shaped snapshot with matching key counts;
- the acceptance suite passes on the candidate;
- licence and support decisions are recorded;
- a rollback drill has succeeded, or the point of no return is explicitly accepted;
- the maintenance window, owner and communication are agreed.

## Choose the migration pattern

| Pattern | Use when | Main risk |
|---|---|---|
| Offline snapshot and restore | Downtime is acceptable and the dataset fits the window | Restore time and module data loss |
| Replication-based move | Both engines can replicate from the source and the RDB formats interoperate | Format mismatch; a replica that syncs but omits module data |
| Dual-write or change-data-capture | Near-zero downtime, and the application can write to both | Divergence, ordering, and rollback after new-only writes |
| Blue-green with a client switch | Clients can be repointed atomically and reads can be shadowed | Split traffic during the switch and stale connections |

If the engines cannot exchange persistence data, replication-based migration is not available; fall back to snapshot or dual-write.

## Step-by-step

### 1. Freeze the inventory

Record the exact source engine and version, module versions, client versions, dataset size and key counts by type. This is the baseline every later check compares against.

### 2. Prepare the candidate

- Configure memory, eviction and persistence for the target role.
- Load every required module at the expected version.
- Apply ACLs and TLS; do not migrate onto a less secure instance "temporarily".
- Set `maxmemory` and the eviction policy deliberately, not by default.

### 3. Seed and verify data

For snapshot migration:

```text
# source
BGSAVE
# copy the resulting RDB to the candidate host
# candidate
# start against the RDB (dir/dbfilename) and let it load
DBSIZE
INFO keyspace
```

Then compare, per logical database: key count, counts by type, a value sample per type, TTL spread and a hash of a bounded key sample. Investigate every difference before proceeding.

For dual-write, compare continuously with a reconciliation job and alert on divergence, not only at the end.

### 4. Rebuild indexes

Search indexes are normally rebuilt from the underlying data, not copied. Recreate each index with the same schema, wait for indexing to complete (`FT.INFO` reports progress), and diff query results. JSON/time-series data must already have been verified in step 3.

### 5. Warm and measure

Run the application's read-only workload against the candidate and compare p50, p99, error rate and memory. Fix regressions before any write traffic.

### 6. Cut over

1. Announce the window and the rollback deadline.
2. Stop or pause writers, or enter the dual-write phase.
3. Confirm the final replication offset or reconciliation is clean.
4. Repoint clients; drain old connections.
5. Run the acceptance suite against the new endpoint.
6. Keep the source read-only and reachable.

### 7. Verify and close

- Application errors, latency and queue depth are within budget.
- Key counts and TTLs continue to match or reconcile.
- Backups run and a restore of the new engine succeeds.
- Monitoring reads the new engine's fields.
- After the rollback deadline, decommission the source and its credentials.

## Rollback

Rollback is only clean while the source can still represent all data.

- **Before new-only writes:** repoint clients back, restore any writes made to the candidate, and re-run the acceptance suite.
- **After writes in a data type or module the source lacks:** rollback loses those writes. Decide the acceptable loss or eliminate the possibility by deferring such writes.
- **After index rebuilds:** plan the time to rebuild the reverse direction too.

Document the point of no return as a time and a condition, not a feeling.

## Post-migration

- Re-baseline capacity and alerts; do not inherit the source's thresholds.
- Review the licence inventory now that the engine changed.
- Keep the migration notes with the versions and evidence for the next reviewer.
- Schedule a restore drill on the new engine; a successful migration is not proof of recoverability.

## Failure handling

| Symptom | Likely cause | Action |
|---|---|---|
| Candidate loads but key count is lower | Module data dropped or a type unsupported | Stop; restore from source; verify module support |
| Queries return fewer documents | Index schema or dialect difference | Compare `FT.INFO`, rebuild, diff result sets |
| Clients reconnect-loop | Cluster mode, TLS or auth mismatch | Test with the exact driver; check `INFO` fields |
| Latency regression after cutover | Different threading, eviction or persistence settings | Compare configuration; roll back if the budget is breached |
| Divergence in dual-write | Ordering, retries or partial failures | Pause, reconcile from a snapshot, then resume |

Report blocked work as blocked: name the failed check, the versions involved, and what would resolve it. Do not describe an unverified migration as successful.

## Sources

See [sources](sources.md).
