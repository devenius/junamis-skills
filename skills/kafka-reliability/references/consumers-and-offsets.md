# Consumers, offsets and rebalances

## When to load this reference

Load when choosing commit strategy, handling poison messages, diagnosing rebalances, resetting offsets, or replaying data.

## Offsets

An offset is a position in a partition, not a record identity. Each consumer group commits offsets to `__consumer_offsets`, keyed by group, topic and partition.

- **Committed offset** = where a new member resumes.
- **Position** = where this consumer is now.
- **Log end offset minus committed offset** = lag.
- If the committed offset falls below the log start offset (retention deleted it), the consumer gets `OffsetOutOfRange` and applies `auto.offset.reset`.

`auto.offset.reset` values: `earliest`, `latest`, `none` (throw). Choose deliberately per consumer:

- business consumers that must not miss data: `earliest` for a new group, but a typo in `group.id` would reprocess everything;
- realtime-only consumers: `latest`, accepting the gap;
- high-risk consumers: `none`, so a missing offset fails loudly.

## Commit strategy

| Strategy | Guarantee | Use when |
|---|---|---|
| `enable.auto.commit=true` | At-most-once-ish: commits on poll interval, not after processing | Only when loss is acceptable |
| Manual sync after processing | At-least-once | Business events with idempotent effects |
| Manual sync before processing | At-most-once | Telemetry that may be dropped |
| Transactional offsets | Exactly-once in Kafka | Read-process-write pipelines |
| Async manual commit | At-least-once with a smaller latency cost | High throughput with careful error handling |

`commitSync` gives a definite result; `commitAsync` is faster but a failed commit may be retried out of order. A common pattern is async during processing and a final sync commit on revoke or shutdown.

Commit the offset of the **next record to process** (`record.offset() + 1`) when committing per record, or the position after a batch.

## Rebalances

A rebalance reassigns partitions when members join, leave, or are evicted.

Classic protocol:
- eager assignors revoke all partitions then reassign;
- cooperative assignors revoke only moving partitions;
- `max.poll.interval.ms` bounds time between polls, `session.timeout.ms` bounds heartbeats, `heartbeat.interval.ms` tunes detection.

Consumer protocol (`group.protocol=consumer`, KIP-848):
- broker-side incremental assignment, no group-wide barrier;
- broker controls heartbeat/session/assignors;
- client `heartbeat.interval.ms`, `session.timeout.ms` and `partition.assignment.strategy` are unsupported.

Common causes of storms:

- processing takes longer than `max.poll.interval.ms` (the member is evicted);
- long GC pauses exceed the session timeout;
- a member crashes during assignment;
- a rolling deploy restarts members rapidly;
- mixed protocols or incompatible assignors;
- `max.poll.records` too large for the handler.

Diagnosis: consumer logs for "member was removed" reasons, broker group metrics for rebalance rate, and application timing. Fix the cause (bound batch size, move slow work to a bounded worker pool with correct commit semantics, tune timeouts deliberately), not the symptom.

Rebalance listener responsibilities:

```java
public void onPartitionsRevoked(Collection<TopicPartition> parts) {
    // finish or checkpoint in-flight work, then commit offsets for `parts`
}
public void onPartitionsAssigned(Collection<TopicPartition> parts) {
    // initialize per-partition state
}
```

Do not block indefinitely in a listener; it delays the group.

## Poison messages

A record that always fails blocks its partition if the consumer never advances.

Design a policy:

1. Attempt bound: a header counter or a retry topic with a delay.
2. Classify: transient (retry) versus permanent (DLQ).
3. DLQ record: original value, key, headers, source topic/partition/offset, error, attempts, timestamp.
4. Alert on DLQ depth and age.
5. Replay tool: read the DLQ, fix the handler, republish, and dedupe.
6. Record every skipped record; silent skip is data loss.

Do not commit past a poison record without either a DLQ or an explicit, recorded decision.

## Offset reset and replay

Resetting is destructive: it changes what a group will process next.

```bash
# Inspect first
kafka-consumer-groups.sh --bootstrap-server "$B" --describe --group "$G"

# Dry run is the default; add --execute only after review
kafka-consumer-groups.sh --bootstrap-server "$B" --group "$G" \
  --topic "$T" --reset-offsets --to-datetime 2026-12-01T00:00:00.000 \
  --dry-run
```

Rules:

- The group must be empty (no active members) for the reset.
- Export current offsets before resetting.
- Prefer `--to-datetime` or `--to-offset` with a known safe point.
- Understand whether downstream effects are idempotent; a replay can duplicate charges or emails.
- `--to-earliest` can be enormous; check retention and volume first.
- Deleting a group discards its offsets; prefer reset.

Replay strategy: a separate replay group writing to a dedicated topic is often safer than resetting the production group.

## Consumer concurrency and shutdown

- One thread per `KafkaConsumer`; it is not thread-safe.
- Workers commit only completed work; a shared commit of assigned ranges loses records.
- Shutdown: stop polling, drain in-flight work within a bound, commit, close. A `SIGKILL` widens the duplicate window.

## Acceptance checks

- Rebalance during processing: no partition handled by two members, no offset regression.
- Poison record: reaches DLQ after bounded attempts; partition advances.
- Reset: dry run reviewed, offsets exported, replay effects deduped.
- Shutdown: in-flight batch finished or replayed, commit consistent.
