# Durability

## When to load this reference

Load when choosing `PRAGMA synchronous`, stating what a crash may lose, or testing a power-loss claim.

## The three levels

| `synchronous` | Meaning | Power-loss outcome |
|---|---|---|
| `OFF` | Never waits for the OS to flush | Recent commits may be lost and the database may be corrupted |
| `NORMAL` | Syncs at the most critical moments; under WAL, not on every commit | Recent committed transactions may be lost; the database should remain consistent |
| `FULL` | Syncs on every commit | Committed transactions survive (assuming the OS, filesystem and hardware honor fsync) |

`EXTRA` exists in some versions and adds syncing of the directory on commit for rollback journals. Treat it as version-dependent.

## What WAL changes

Under WAL, the commit is an append to the WAL. With `synchronous=FULL`, the WAL is synced on each commit. With `NORMAL`, syncs happen at checkpoints, so a power loss can lose transactions committed since the last checkpoint, but the WAL and database should not be left half-written and corrupt.

The official documentation states the trade-off plainly: with `synchronous=NORMAL` in WAL mode, "transactions are no longer durable and might rollback following a power failure or hard reset". The database is not expected to be corrupted, but committed work can disappear.

## Choosing

1. Ask what may be lost on power loss: nothing, the last few seconds, or anything not yet backed up.
2. `FULL` when a committed transaction must not be lost (payments, records the user believes are saved).
3. `NORMAL` when losing recent commits is acceptable but corruption is not (caches, rebuildable indexes, high-write telemetry).
4. `OFF` only for disposable data such as tests, never for user data.

State the guarantee in user terms: "after the app says 'saved', a crash cannot lose the record" is a `FULL` promise; "the database will not be corrupt, but the last few writes may be lost" is `NORMAL`.

## Platform caveats

- fsync is only as good as the OS, filesystem, drive cache and virtualized storage. Some SD cards and cheap SSDs lie about flushing.
- macOS has `PRAGMA fullfsync` and `checkpoint_fullfsync` for stricter behavior; they are platform-specific.
- Mobile operating systems may suspend or kill the app; a transaction in flight is rolled back, which is safe, but an unsynced `NORMAL` commit may be lost.
- Power loss is not the only risk: an OS crash, a forced kill, or a full disk mid-write. The database is designed to recover to a consistent state, but the durability of recent commits depends on the sync mode.

## Testing the claim

You cannot honestly claim a durability guarantee without a test that matches it:

1. Use a real device or a VM whose storage you can power off.
2. Write a known sequence with the production pragmas.
3. Cut power (VM reset or a fault-injection filesystem) rather than killing the process cleanly.
4. Reopen, run `PRAGMA integrity_check`, and count which committed rows survived.
5. Record the result and compare with the stated guarantee.

If you cannot run this, say the guarantee is documented but unverified in this environment.

## Checklist

- `synchronous` recorded per connection.
- Guarantee stated in user terms.
- `OFF`/`MEMORY` never used for persistent data.
- Crash test run or explicitly marked unverified.
