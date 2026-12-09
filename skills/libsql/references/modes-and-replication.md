# Modes and replication

## The four shapes

1. **Embedded local.** The process opens a `file:` database. This is SQLite with libSQL's code; no network, no tokens.
2. **Remote only.** The client opens an `http(s)://`, `ws(s)://` or `libsql://` URL and every query goes to `sqld`.
3. **Embedded replica.** The client keeps a local file and a `syncUrl` to a remote primary. Reads are local; writes are sent to the primary and reflected back after a sync.
4. **Self-hosted server.** You run `sqld`; clients use shapes 2 or 3 against it.

## Write path and consistency

- There is one writer for a database. Replication moves the log to replicas; it does not allow parallel writers.
- A replica read sees the last successfully applied frame. Between a remote write and the next sync, the local read is stale.
- Sync can be periodic or triggered manually. For a read that must observe a just-committed write, read from the primary or sync first.
- Conflict handling belongs to the primary's single-writer ordering. Do not design multi-primary writes.
- A frame that fails to apply leaves the replica behind; check errors and lag rather than assuming convergence.

## Choosing

| Signal | Lean toward |
|---|---|
| One process, no sharing | Embedded local |
| Many app servers, central data | Remote server |
| Mobile/desktop/edge, read-heavy, tolerant of short staleness | Embedded replica |
| Strict read-after-write | Remote primary read, or sync-before-read |
| Air-gapped or offline | Embedded local; sync when connected |
| Multi-tenant isolation | One database per tenant behind scoped tokens |

## Replica lifecycle

- **Provision:** start from an empty file or a snapshot, then sync. Verify the row count and a known table.
- **Operate:** watch lag, sync errors and disk growth. Bound the local file with retention or re-provisioning if needed.
- **Rebuild:** stop the client, move the old file aside, recreate and let it sync from the primary. Never hand-edit a replica.
- **Recover:** if the primary is lost, restore it from backup first; replicas cannot reconstruct the primary.

## Anti-patterns

- Treating a replica as a backup.
- Putting the database file on NFS/SMB and expecting locking to work.
- Running migrations against a replica.
- Assuming a replica is fresh because the process is running.
- Sharing one admin token across tenants.
