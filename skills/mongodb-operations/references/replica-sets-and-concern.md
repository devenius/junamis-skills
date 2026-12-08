# Replica sets and concern

Load this for topology, elections, failover, rollback and the meaning of "acknowledged".

## Topology

- A replica set has one primary (writes) and secondaries (replicate the oplog). Members vote; an arbiter votes but holds no data.
- Recommended: three data-bearing members (or two data + one arbiter for cost, at the price of no data redundancy on the third vote).
- Priorities decide election preference; hidden members serve workloads but never become primary; delayed members lag deliberately for rollback protection.
- Tags plus read preference route reads to specific members or regions.

## Discovery

```javascript
rs.status()            // members, state, health, lag clues
rs.conf()              // configuration, priorities, tags
db.hello()             // isWritablePrimary, primary, hosts, tags
db.serverStatus().oplog // window if exposed, or check oplog size
db.getReplicationInfo() // log length, time diff (where available)
```

## Durability semantics

- `w:1`: the primary acknowledged. A failover to a member without that write loses it.
- `w:majority`: a majority of voting members acknowledged. Survives the failure of a minority.
- `j:true`: journaled. `writeConcernMajorityJournalDefault` controls whether majority implies journaling (true by default in recent versions; verify).
- `wtimeout`: the call returns after the timeout even if the write later applies. It is not an abort.

The durability contract in user terms: "after this call returns, a crash of up to N members will not lose the write; a regional outage may lose up to X seconds."

## Read concern and preference

| Option | Meaning | Use |
|---|---|---|
| `local` | Data on the queried member; may roll back. | Default, fastest. |
| `majority` | Data acknowledged by a majority. | When rolled-back reads are unacceptable. |
| `snapshot` | Transaction-consistent snapshot. | Inside transactions. |
| `linearizable` | Reflects all prior majority writes; slowest. | Rare, strong correctness cases. |

Read preference `secondary` can be stale; use causal sessions (`afterClusterTime`) if the user must see their own write. Measure lag before routing reads to secondaries.

## Elections and failover

- The primary steps down when it sees a higher-priority or more up-to-date candidate or loses a majority for `electionTimeoutMillis`.
- The new primary must be the most up-to-date of a majority.
- Clients with a correct driver rediscover the primary; retryable writes handle many transient errors, but multi-step application workflows still need idempotency.
- A planned stepdown (`rs.stepDown()`), `freeze`, or maintenance should be tested.

## Rollback

After a failover, writes that the old primary acknowledged but that never reached the new primary are rolled back. The old primary saves a rollback file. `w:1` is exactly the case that can lose writes this way. Decide whether you need to inspect or apply rollback files; do not apply them blindly.

## Failure drills

1. Confirm write concern and read preference.
2. Record oplog window and lag.
3. Perform a planned failover, measure unavailability, confirm the application recovers.
4. Kill a secondary, confirm replication catches up.
5. Restore from backup separately (see backup-and-pitr.md).
6. Record timings and gaps; do not claim a drill passed unless it ran.

## Anti-patterns

- Two-member set with no arbiter or third vote.
- All members in one rack/region.
- Secondary reads for read-your-writes paths.
- Assuming majority write concern equals zero data loss under any failure.
- Ignoring rollback files after an unplanned failover.
