# Failure modes

Diagnostics for the DR failures that are most often mistaken for success.

## Backup theatre

**Looks like:** backup jobs are green, the dashboard shows 100% success, nobody has restored.
**Why it happens:** success is measured at the backup, not at the restore.
**Diagnose:** find the last restore record. If there is none, the capability is `unverified` regardless of job status. Check the artifact is readable, decryptable and from the expected source.
**Recover:** schedule a restore into isolation; record duration and integrity; treat the gap as a risk until closed.

## The untested failover

**Looks like:** database promotion and DNS work in the drill; the application cannot authenticate in a real event.
**Why it happens:** the drill tests the infrastructure step, not the whole journey.
**Diagnose:** enumerate everything the journey needs: identity, secrets, certificates, quotas, network, third-party allowlists, feature flags, capacity.
**Recover:** include those in the drill; verify the critical journey end to end.

## Failback amnesia

**Looks like:** a successful failover, then weeks of divergence, then an unplanned merge.
**Why it happens:** failover is exciting and failback is tedious.
**Diagnose:** ask which copy is authoritative now and how you know.
**Recover:** stop writes, designate authority, reconcile with an owner, re-establish replication, then fail back in a window.

## Split brain

**Looks like:** both sites accept writes; counts differ; duplicates appear.
**Why it happens:** promotion without fencing, quorum or lease.
**Diagnose:** compare write logs and sequences per site.
**Recover:** fence one side immediately; reconcile by key; do not merge blindly. Add fencing before the next attempt.

## Optimistic RPO

**Looks like:** "we replicate continuously" but the measured restore point was hours old.
**Why it happens:** lag was hidden, or the replica was the one that failed, or the async lag grew under load.
**Diagnose:** record replication lag over time, including peak; measure the restore point at failure, not at a quiet moment.
**Recover:** re-tier, shorten lag, add a second copy, or accept the loss in writing.

## Optimistic RTO

**Looks like:** the target is an hour; the drill took six.
**Why it happens:** only execution was timed; detection, decision, access and verification were excluded.
**Diagnose:** time each phase from first customer impact.
**Recover:** reduce the slowest phase: automate detection, pre-authorise decisions, pre-stage access, simplify steps.

## Stale standby

**Looks like:** the standby runs an old schema, old flags or an old dependency.
**Why it happens:** it is not on the deployment path.
**Diagnose:** compare versions and configuration between primary and standby.
**Recover:** deploy to it regularly; verify before promoting.

## Unprotected keys

**Looks like:** the restore runs but the data cannot be decrypted.
**Why it happens:** the key lived with the system that was lost.
**Diagnose:** attempt a decrypt in the drill using only the documented escrow.
**Recover:** escrow keys separately, restrict access, test.

## Capacity collapse

**Looks like:** failover succeeds, then the standby saturates under real traffic.
**Why it happens:** the standby is sized for idle, not peak.
**Diagnose:** compare standby capacity with measured primary peak, including headroom.
**Recover:** reserve capacity, warm pools, raise quotas, or plan degradation.

## Drill as demo

**Looks like:** a polished exercise that always follows the known-good path.
**Why it happens:** the goal became "show DR works" instead of "find what does not".
**Diagnose:** count the deviations found. Zero is suspicious.
**Recover:** inject complications, remove the key person, start from declaration, and reward the findings.

## Reporting

State one of:

- `verified` — objective approved, evidence recorded, within target.
- `partially verified` — some evidence exists; name what was not tested.
- `unverified` — no evidence; name what is missing.
- `blocked` — an access, dependency or owner decision prevents evidence; name it.

Never describe an unexercised path as working.
