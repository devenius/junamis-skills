# Topic design: names, partitions, keys, retention

## When to load this reference

Load when creating or reviewing a topic, deciding partitions or keys, or choosing between retention and compaction. For producer or consumer settings, load [producers and consumers](producer-consumer.md) instead.

## Naming

A topic name is an API. Use a stable scheme and write it down:

```
<domain>.<entity>.<event>.<version>      orders.order.placed.v1
<domain>.<entity>.<purpose>              orders.order.state
<env>.<domain>.<entity>.<event>          only when clusters are shared
```

Rules that age well:

- Lowercase, dot- or hyphen-separated, no dates or consumer names.
- Encode the event or purpose, not the producing team's sprint.
- Version only when a breaking contract needs a parallel topic; prefer schema evolution inside one topic.
- Reserve internal prefixes (`__consumer_offsets`, `__transaction_state`, `__share_group_state`, `__remote_log_metadata`) and never create a topic that collides with them.
- Document owner, schema subject, retention, and downstream consumers next to the name.

## Partitions

Partition count caps consumer parallelism and sets ordering granularity. It is cheap to increase and effectively impossible to decrease without recreating the topic.

Estimate from the consumer side:

```
partitions >= peak consumer throughput per instance / slowest instance throughput
partitions >= desired peak parallelism with 20-40% headroom
```

Then sanity-check the producer and broker:

- file handles and segment counts grow with partitions per broker;
- controller and metadata work grows with total partitions;
- rebalances are slower with many partitions per group;
- one partition per broker disk may be a better unit than a raw count.

Avoid extremes. A single partition serializes everything; thousands of nearly empty partitions add coordination cost without throughput.

Increasing partitions changes the default key-to-partition mapping for every key. If ordering per key matters, either accept a migration window or create a new topic, replay, and switch consumers.

## Keys

The key decides both ordering and distribution.

- **Ordering:** all records with the same key go to one partition, so they are consumed in order by one consumer.
- **Distribution:** a low-cardinality key (country, status, tenant with one giant tenant) creates hot partitions.
- **Null keys:** the producer's sticky partitioner spreads load but gives no per-entity ordering.

Choose the smallest key that still separates the entities that must be ordered. Measure the distribution from real data before committing. If a key is inherently skewed, options are: salt the key and reorder downstream, split the hot entity into sub-keys with a sequence number, or accept a dedicated partition for the hot entity.

Never key by a field that changes during the entity's lifetime; the same entity would move partitions and lose ordering.

## Retention

`cleanup.policy=delete` with `retention.ms` and `retention.bytes` is the default for event streams.

- Retention deletes whole segments, so the effective window is between `retention` and `retention + segment.ms`. Set `segment.ms` deliberately for short windows.
- Size the window from: slowest consumer outage, disaster-recovery replay, reprocessing needs, and any regulatory requirement. Take the maximum.
- `retention.bytes` protects disk but can delete data before the time window; know which limit binds.
- Tiered storage separates local and remote retention (`local.retention.*` versus `retention.*`), but requires a remote storage plugin and has limitations, including no compacted-topic support.

## Compaction

`cleanup.policy=compact` keeps the latest record per key. It is a state snapshot, not a log of everything.

- Every record in a compacted topic needs a key; keyless records are rejected or make the topic unusable.
- Tombstones (null value) mark deletion and are retained for `delete.retention.ms`, then disappear. A new consumer starting from the beginning may never see a delete.
- Compaction is asynchronous: duplicates remain until cleaning. Read the latest per key in the application or use a state store.
- `min.cleanable.dirty.ratio`, `min.compaction.lag.ms` and `max.compaction.lag.ms` trade space against freshness.
- Combining `delete,compact` gives a compacted window plus a time-bounded audit tail; document which consumer relies on which.

## Replay and reset

A topic is replayable only while the data exists. Before shortening retention, export the intended replay set or verify every consumer can meet the new window. Resetting a consumer group is a separate, destructive operation owned by `kafka-reliability`.

## Review checklist

- [ ] Name follows the documented scheme and has an owner.
- [ ] Partition count is justified from consumer throughput and headroom.
- [ ] Key cardinality and skew were measured, not assumed.
- [ ] Retention window covers the slowest outage plus replay and DR needs.
- [ ] Compaction consumers tolerate duplicates and expired tombstones.
- [ ] Replication factor and `min.insync.replicas` are stated.
- [ ] A partition-count change would not silently break ordering.
