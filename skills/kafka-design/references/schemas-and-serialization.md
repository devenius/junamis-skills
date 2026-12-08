# Schemas and serialization

## When to load this reference

Load when choosing a record format, defining registry subjects, setting a compatibility mode, or evolving a record that other teams consume.

## Why it matters

Kafka stores bytes; the schema is a contract between independent producers and consumers that deploy on different schedules. A change that compiles on the producer can break every consumer at deserialization time. Treat the schema as a public API with an owner and a version history.

## Format choice

| Format | Strengths | Costs | Use when |
|---|---|---|---|
| Avro | Compact binary, strong schema evolution, wide registry support | Needs a schema to read, less readable on the wire | Event streams with many evolving consumers |
| Protobuf | Language-neutral, field numbers, good tooling | Optionality and default semantics need discipline | Polyglot services, gRPC-adjacent systems |
| JSON Schema | Human-readable, easy debugging | Larger, weaker typing, permissive parsers | Low volume, interoperability, early prototypes |
| Raw JSON / bytes | No registry | No contract, no evolution safety | Truly internal, short-lived, documented |

Whatever the format, define: field names, types, nullability, units, time format, enum values, and who owns the schema.

## Registry and subjects

A schema registry maps a subject to a versioned schema. Common strategies:

- **TopicNameStrategy:** subject is `<topic>-key` or `<topic>-value`. Simple, one schema per topic.
- **RecordNameStrategy:** subject is the record's fully qualified name. Several event types can share a topic.
- **TopicRecordNameStrategy:** subject combines topic and record name. Useful for multi-type topics with per-type evolution.

Choose one strategy per cluster or domain and document it. Mixing strategies makes compatibility checks inconsistent.

Embed the schema ID in each record (the standard registry wire format does this) so consumers can deserialize old and new data with the same code.

## Compatibility modes

| Mode | New schema may | Breaks |
|---|---|---|
| Backward | Delete fields, add optional fields with defaults | Consumers using the new schema on old data are fine; old consumers on new data may fail on removed fields |
| Forward | Add fields, delete optional fields | New consumers read old data; old consumers read new data |
| Full | Both constraints | Strongest, slowest to evolve |
| None | Anything | Everyone |

Check the registry's exact definition and defaults: "optional" and "default" mean different things in Avro, Protobuf and JSON Schema. Do not present one format's rule as universal.

Recommended default for a topic with independently deployed consumers: `BACKWARD_TRANSITIVE` or `FULL_TRANSITIVE`, so every historical version stays readable.

## Safe evolution rules

- Add fields as optional with a documented default.
- Never reuse a field name or number for a different meaning.
- Never change a type in place; add a new field and migrate.
- Enums: consumers must tolerate unknown values, or add values only after everyone deploys.
- Renaming is a delete plus add unless the format supports aliases; check the format.
- A required field is a breaking change for producers that do not send it.
- Changing the key schema is as breaking as changing the value; key schemas are often neglected.

## Breaking changes

When a change cannot be compatible:

1. Create a new topic or a new subject version with a major version in the name.
2. Dual-write or mirror from the old topic.
3. Migrate consumers one at a time, with a lag check.
4. Deprecate the old topic only after the retention window has passed and no consumer reads it.
5. Never delete the old schema while old data may still be read.

## Validation

```bash
# With a registry-backed project, use its compatibility endpoint or CLI, for example:
curl -s "$REGISTRY/compatibility/subjects/$SUBJECT/versions/latest" \
  -H 'Content-Type: application/vnd.schemaregistry.v1+json' \
  -d @new-schema.json
```

Also run the project's own serializer round-trip test against a sample of historical records, not just the newest one. Record which compatibility mode was checked and which was not.

## Anti-patterns

- A topic with no owner and no schema history.
- Passing raw ORM rows or internal DTOs as the wire format.
- Adding a required field and assuming consumers update first.
- Storing secrets or personal data in record values without a field-level plan; schema governance is not a substitute for `security-secrets` guidance.
- Treating the registry as optional because "we control both sides"; independent deploys make that false eventually.
