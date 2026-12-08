# Schema evolution

Version anchor: policy is broker-neutral. Serialization formats and registry behavior must be checked in the project; broker version claims are limited to Kafka 4.4.0 and RabbitMQ 4.4.1 (2026-12-08).

## Why it is a delivery problem

A message can sit in a queue or a log for the whole retention window, and consumers deploy independently. At any moment, old and new producers and consumers coexist. A schema change is therefore a distributed-systems change, not a code change: the compatibility rule and the deploy order decide whether the pipeline breaks.

## Compatibility modes

| Mode | Meaning | Consumer upgrade order |
|---|---|---|
| Backward | A new consumer can read old data | Consumers first, then producers |
| Forward | An old consumer can read new data | Producers first, then consumers |
| Full | Both directions | Either, within one version |
| None | No guarantee | Stop the world, drain, migrate |

For long-lived event logs, **full** compatibility for a window is the safest target. For queues with short retention, backward compatibility plus a fast consumer deploy may be enough. State which you need and why.

## Rules that work across formats

1. **Additive only by default.** New optional fields with defaults; consumers ignore unknown fields.
2. **Never repurpose a field.** Changing meaning or type in place corrupts old data.
3. **Never renumber or reuse field tags** (Protobuf/Avro) or property ids.
4. **Deprecate before removing.** Announce, write the new field, migrate consumers, measure usage, wait longer than retention plus the slowest deploy, then remove.
5. **Keep required fields to the minimum.** A new required field breaks every old producer.
6. **Enum changes are breaking.** Consumers must have an unknown-value branch; add values only with that tolerance.
7. **Tolerant reader.** Consumers should not crash on an unknown field or an unknown enum value; they should log and use a safe default.
8. **Version the type, not the broker.** `order.placed` v1, v2, v3; one topic can carry multiple versions during a transition.

## Serialization notes

- **JSON**: easy and tolerant, but no schema enforcement unless validated. Document types, validate on ingest, and beware numeric precision (money, ids) and timestamp formats.
- **Avro**: schema-based, common with registries; reader/writer schema resolution handles added fields with defaults.
- **Protobuf**: field numbers are the contract; unknown fields are retained; enums need an unspecified zero value.
- **MessagePack / others**: check whether the library preserves unknown fields and how it handles type changes.

Do not assume a registry enforces what you think; read its configured compatibility level per subject.

## Deploy sequences

**Backward-compatible addition (most common):**

1. Consumer tolerates the new optional field (deploy first).
2. Producer starts writing it.
3. Backfill or replay if consumers need historical values.
4. Remove the old field only after a deprecation window.

**Breaking change:**

1. Introduce `order.placed.v2` as a new type or a new field set, with both versions published during the transition.
2. Upgrade consumers to handle v1 and v2.
3. Switch producers to v2.
4. Stop v1 after retention plus the slowest consumer.
5. Delete the old schema only when no retained message uses it.

## Poison messages from schema mismatch

A deserialization failure is permanent. Do not retry it forever. Route it to a DLQ with the raw payload, the schema id and the error, alert the producer owner, and replay only after the fix. A schema mismatch is a governance failure: the producer changed something outside the agreed rule.

## Testing

- Contract test: the current consumer against the previous and next schema versions.
- Registry check in CI (`compatibility` command) before merge.
- Round-trip test for the serializer, including unknown fields and nulls.
- A retained old message fixture consumed by the new code.
- A new message consumed by the previous release during a rolling deploy.

## Common mistakes

- Removing a field the day after consumers "should" have upgraded.
- Changing a field from string to number and calling it compatible.
- Assuming all messages in a topic have the same schema version.
- No owner for the schema, so anyone can change it.
- A registry set to `NONE` while the team believes it is enforcing compatibility.
