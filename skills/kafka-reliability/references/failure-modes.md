# Kafka reliability failure modes

## When to load this reference

Load when a delivery symptom needs a likely cause, a detection method, a safe recovery and a residual-risk statement. Establish the guarantee of each hop before acting.

## Duplicate processing

**Detect:** the same business event appears twice downstream (two charges, two emails, two inventory decrements) after a deploy, rebalance or crash.

**Cause:** at-least-once consumption with a non-idempotent effect, a commit after the effect but a crash before the commit, or a retry of an already-applied operation.

**Recovery:** make the effect idempotent (unique key, inbox table, provider idempotency key), then reconcile the duplicates already produced. Do not simply reduce retries; the duplicate window remains.

## Record loss after acknowledgment

**Detect:** a producer got a successful send, but the record is absent from the topic.

**Cause:** `acks=1` with a leader failure, `min.insync.replicas=1`, unclean leader election, or retention deletion before consumption.

**Recovery:** raise acks and min ISR, keep unclean election off, verify with a forced-failure test. Past loss is not recoverable from Kafka; check a mirror or downstream log.

## Consumer stuck on a poison record

**Detect:** one partition's lag is flat; the consumer logs the same offset and exception repeatedly.

**Cause:** no DLQ policy and an unbounded retry.

**Recovery:** route to a DLQ after bounded attempts with full context, alert on depth, and replay after the handler is fixed. A silent skip is data loss and must be recorded.

## Rebalance storm

**Detect:** high rebalance rate, members cycling, commit failures, lag saw-tooth, partitions revoked repeatedly.

**Causes:** handler slower than `max.poll.interval.ms`, GC pauses beyond the session timeout, crash during assignment, mixed protocols, rapid deploys.

**Recovery:** stop deploys; read the leave reason; bound batch size or processing time; tune timeouts deliberately. Scaling consumers mid-storm usually worsens it.

## Commit gap (offset ahead of work)

**Detect:** records missing downstream although lag is zero.

**Cause:** auto-commit, async commit of unprocessed ranges, or a worker pool committing assigned rather than completed offsets.

**Recovery:** reset to the last known safe offset after exporting current offsets; reconcile downstream effects. Treat the reset as destructive.

## Zombie producer

**Detect:** two instances write for the same logical producer; order breaks or duplicates appear.

**Cause:** a non-transactional producer restarted while the old one still runs, or the same `transactional.id` reused without fencing.

**Recovery:** use a unique `transactional.id` per instance and let fencing abort the old one; verify only one instance is live. A plain idempotent producer does not fence.

## Transaction stuck

**Detect:** producer hangs in a transaction; coordinator errors; the transactional ID holds a lock.

**Recovery:** abort with the same transactional ID from a fresh producer, inspect the transaction coordinator, and never start a second instance with the same ID to "break" the lock. Follow the transaction-protocol documentation.

## Unclean leader election / silent truncation

**Detect:** offset gaps, diverged replicas, `UncleanLeaderElectionsPerSec > 0`.

**Meaning:** acknowledged records may be gone. Preserve logs and identify the loss; restore from a mirror if one exists. Do not overwrite the surviving replica.

## Replication lag / DR gap

**Detect:** MirrorMaker replication latency and mirror lag grow; checkpoint latency grows; the target is far behind.

**Cause:** insufficient mirror capacity, network, throttling, or source burst.

**Recovery:** scale the mirror, raise throttles within a window, and re-evaluate RPO. A failover while lag is high loses the difference.

## Schema mismatch on replay

**Detect:** deserialization failures when reprocessing old records.

**Cause:** the current consumer code cannot read historical schema versions.

**Recovery:** use a compatible reader or the schema registry's historical schema; never mutate old records in place.

## Group collision

**Detect:** two applications with the same `group.id` split data; each sees half.

**Recovery:** unique group IDs per application; reset only with confirmation and an exported offset.

## Reporting template

State: the observed symptom and evidence, the hop that is proven broken, the hops ruled out, the guarantee that actually held, the recovery taken, data already lost or duplicated, the acceptance test, and what remains unverified.
