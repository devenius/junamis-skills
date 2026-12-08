# Kafka design failure modes

## When to load this reference

Load when a design is suspected of causing skew, replay gaps, ordering bugs, duplicate effects or consumer contention. Each entry gives a detection method, the design cause and the fix.

## Hot partition

**Detection:** per-partition byte-in rate, lag and consumer time diverge; one partition is always the last to catch up.

**Cause:** low-cardinality key, a dominant tenant, or a null-key workload that happens to stick.

**Fix:** measure key counts from real data. Re-key with a finer entity ID, salt a hot key and restore order downstream with a sequence number and per-entity state, or give the hot entity its own topic. Do not just add partitions; the hot key still hashes to one.

## Too few or too many partitions

**Too few:** consumers sit at the partition cap while lag grows; adding consumers does nothing.

**Too many:** rebalances take minutes, file handles and metadata grow, and per-partition throughput is poor.

**Fix:** size from the slowest consumer's throughput with headroom, then review the cluster's partition budget. Increasing partitions remaps keys; if ordering matters, migrate to a new topic and replay.

## Ordering assumption violated

**Detection:** downstream state shows an older event after a newer one for the same entity.

**Causes:** retries without idempotence, two producers for the same key, a repartition join, parallel processing inside a consumer, or a partition-count change.

**Fix:** state the real guarantee. Keep one producer per key domain, enable idempotence, process a key on one worker, or attach a monotonic version and reject stale updates downstream.

## Duplicate side effects

**Detection:** the same business event appears twice in an external system (two charges, two emails) after a rebalance or restart.

**Cause:** at-least-once consumption with a non-idempotent effect.

**Fix:** idempotency key at the external boundary, a dedupe table, or a transactional outbox/inbox. Kafka transactions alone do not cover an HTTP call.

## Replay gap

**Detection:** a consumer reset finds `OffsetOutOfRange`; the earliest available offset is later than the last processed one.

**Cause:** retention shorter than the consumer outage, or a delayed consumer group.

**Fix:** lengthen retention or enable tiered storage before the next incident; for the current gap, restore from a backup or mirror if one exists, otherwise report the data as lost. Never silently reset to `latest`.

## Schema break

**Detection:** `SerializationException` or deserialization errors after a deploy.

**Cause:** a required field, type change, removed field, or a new enum value with a strict consumer.

**Fix:** roll consumers forward with a compatible reader, use a new subject/topic for a breaking change, and set a transitive compatibility mode so historical data stays readable.

## Group collision

**Detection:** each of two applications sees only part of the stream; lag is split; logs show the same `group.id` in both.

**Fix:** unique `group.id` per application. Resetting offsets to recover is destructive and needs confirmation.

## Retention surprise

**Detection:** disk alarms trigger a cleanup that deletes data a consumer or DR plan needed.

**Cause:** retention chosen for disk, not for replay.

**Fix:** separate event topics from state topics, set `retention.bytes` deliberately, add tiered storage for long windows, and document which consumers rely on which window.

## Unsafe default inheritance

**Detection:** a topic created without explicit configs inherits short retention, replication factor 1, or `min.insync.replicas=1` from broker defaults.

**Fix:** create topics through a reviewed tool or template with explicit configs. Verify with `kafka-configs.sh --describe` after creation.

## Reporting template

State the symptom and measurement, the design decision that caused it, the fix's ordering impact, what data may already be lost, the acceptance check, and what remains unverified.
