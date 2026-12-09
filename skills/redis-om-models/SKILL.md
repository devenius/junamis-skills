---
name: redis-om-models
description: "Define Redis OM entities: choose Hash or JSON storage, set key prefixes and primary keys, embed nested models, declare field and index options (TEXT, TAG, NUMERIC, GEO, VECTOR, sortable), validate input, and apply TTL. Use when creating or reviewing a Redis OM model, when a document shape does not match its index, or when expiry and embedded data behave unexpectedly."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis-om
  category: data-persistence
  kind: capability
---

# Redis OM models

## Purpose and activation

Own the entity definition: what a document is, how it is stored, how it is keyed, which fields are indexed, how it is validated and when it expires. The deliverable is a model with an explicit storage type, key scheme, field/index map, validation rules and TTL policy, plus the evidence that the Redis index matches the model.

This capability is about the shape of data. Query construction belongs to `redis-om-queries`; index rebuilds and data migrations belong to `redis-om-migrations`; connections belong to `redis-om-clients`.

Activate when:

- defining a new Redis OM entity or changing an existing one;
- choosing between Hash and JSON storage;
- a filter, sort or full-text query does not match the model's intent;
- embedded or nested objects serialize incorrectly;
- validation rejects valid data, or accepts invalid data;
- entities need expiry, and the index behavior after expiry matters.

## When not to use

| Concern | Use instead |
|---|---|
| Writing or tuning queries, aggregation or vector search parameters | `redis-om-queries` |
| Creating, rebuilding or migrating an index; backfilling data | `redis-om-migrations` |
| Connection pooling, retries, timeouts or test containers | `redis-om-clients` |
| The underlying Redis data type semantics (Hash, JSON, TTL) | `redis-data-model` |
| Raw index definition and Query Engine field behavior | `redis-search` |
| Generic ORM identity, mapping or relationship theory | `orm-patterns-mapping` |
| Pydantic, attribute or annotation mechanics in one language | `python`, `csharp-dotnet`, `spring-boot-data`, `nodejs` |

Do not use this skill to decide whether an OM is appropriate; that decision belongs to `redis-om` and `redis-om-clients`.

## Project discovery

| Area | What to find |
|---|---|
| Implementation | OM library and version; the mapping API it exposes (Pydantic models, attributes, annotations, Schema). |
| Client | Underlying Redis client and version, because serialization and command support come from it. |
| Server | Redis version; JSON and Query Engine availability; hash-field expiration support (Redis 7.4+). |
| Existing models | Every entity, its file, key prefix, primary key field and storage type. |
| Fields | Names, types, optionality, defaults, nested models, collections, enums, dates and binary data. |
| Indexes | Which fields are indexed, their Query Engine type, sortable/full-text flags, and the index name. |
| Keys | Global and model prefixes, primary key generation, key length, cluster hash tags. |
| Validation | Where input is validated, what happens on error, and whether the model or the API layer owns it. |
| TTL | Which entities expire, for how long, who refreshes them, and whether the index must forget them. |
| Data | Existing key count, document size, and whether old documents match the new model. |
| Acceptance | The observable condition: a filter returns the right set, a document round-trips, or an expiry is observed. |

Read one real key with `TYPE`, `HGETALL` or `JSON.GET` and `TTL` before changing a model. The deployed document shape is the ground truth, not the class definition.

## Workflow

1. **Classify the field set.** Flat scalar fields map naturally to a Hash. Nested objects, arrays of objects, mixed or sparse shapes and polymorphism map naturally to JSON. If the implementation forces a choice, record it.
2. **Name the key.** Write the full key pattern: global prefix, model prefix, primary key. Decide the primary key source (generated ULID, business id, composite) and whether a `:{hash-tag}` is needed for cluster multi-key operations.
3. **List fields with intent.** For each field record type, optionality, default, whether it is filtered, sorted, full-text searched, geospatial or a vector. Only indexed intent should produce an index.
4. **Choose index field types.** TEXT for tokenized language, TAG for exact categories and ids, NUMERIC for ranges and scores, GEO for coordinates, VECTOR for embeddings. A wrong type is a data-model bug, not a query bug.
5. **Model embedded data.** Prefer an embedded model over stringly-typed JSON. Confirm the implementation indexes embedded paths and how it names them.
6. **Place validation.** Constrain type, range, length and format at the model boundary; keep authorization and cross-entity rules in the service. Decide whether an invalid document may exist at all.
7. **Set a TTL policy.** Decide per entity whether expiry is session-like (refresh on use), event-like (fixed window) or absent. Account for index cleanup after expiry.
8. **Reconcile with the index.** Compare the declared fields with `FT.INFO`. If they differ, plan a migration rather than assuming the index changed.
9. **Round-trip and query.** Save, reload, mutate and delete one entity; then run one query per indexed field.
10. **Report.** Record the model, key pattern, storage type, index fields, validation rules, TTL and the unverified behaviors.

### Hash versus JSON

| Dimension | Hash | JSON |
|---|---|---|
| Shape | Flat field/value pairs | Nested objects, arrays, mixed types |
| Partial update | Field-level `HSET` | Path-level `JSON.SET` |
| Number/string typing | Everything is a string on read unless the OM converts | Native JSON types |
| Index paths | Top-level fields | JSONPath expressions into the document |
| Size overhead | Lower per small object | Higher per document, better for complex ones |
| Best fit | Counters, flat entities, field expiry | Rich documents, embedded lists, evolving schema |

The OM may pick the storage type for you (Python distinguishes `HashModel` and `JsonModel`; .NET uses an explicit `StorageType`). Confirm which one a given class produces rather than assuming.

### Field and index options

- **TEXT / searchable:** tokenized; supports full-text matching. Use for names and prose, not ids.
- **TAG:** exact-match and case-insensitive by default; `CASESENSITIVE` preserves case. Use for enums, ids, labels and comma-joined sets. Verify separator handling.
- **NUMERIC:** ranges, comparisons and sorting.
- **GEO:** points; radius queries.
- **VECTOR:** embeddings with algorithm, dimension, distance metric and initialization parameters. Dimension mismatch is a hard error.
- **Sortable:** required for predictable `SORTBY` latency; costs index memory. Mark only fields actually sorted.
- **No index:** the default. Filtering an unindexed field fails or scans; do not rely on it.

### Primary keys and embedded models

- A primary key must be stable and unique. Regenerating it creates a second document rather than updating the first.
- Python defaults to ULID keys, which are sortable by time. Other implementations use the annotated id field or an entity key.
- Embedded models are not separate Redis keys unless you explicitly save them; they live inside the parent document. Index paths point into the parent.
- References to other entities are just ids. The OM does not provide a join, lazy loading or referential integrity; resolve them in the application.

## Correctness, security, performance and operations

**Correctness.** The model is the schema you intend; the index is the schema Redis has. They drift whenever a field changes without a rebuild. Keep old documents in mind: a newly required field is absent in existing data, and a type change may fail deserialization. Version the model or make fields optional during a transition.

**Security.** Validate and bound every field that comes from a user: length, type, allowed values. Do not map secrets, tokens or unnecessary personal data into documents that broad ACLs can read. Embedded JSON must not be built by string concatenation. The Redis user should be least-privilege for the key patterns the models use.

**Performance.** Index every field you filter, but not every field you have: each index field costs memory and write time. Large JSON documents make partial updates and reads expensive. Sortable and vector fields are the heaviest. Hash field expiry (Redis 7.4+) is per field; whole-key TTL is the portable option.

**Operations.** Decide what happens to the index when a document expires. Back up the data, not the index. If the model changes, the migration is an operational event with a window and a rollback. In cluster mode, keep co-located keys in one hash slot. Do not enable an eviction policy that silently deletes entities.

**Version-dependent advice.** Hash-field expiration needs Redis 7.4+. Python OM 1.2 checks the server before using it. JSON and Query Engine are core in Redis 8 but may be modules in older deployments. Vector index options depend on the Query Engine version.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Index/model drift | Query ignores a new field or matches old semantics | `FT.INFO`, compare, rebuild via `redis-om-migrations`. |
| Wrong field type | TAG equality fails; TEXT matches too broadly | Change the declaration and rebuild; re-test each query. |
| Nested data flattened | Embedded list round-trips as a string or is lost | Use JSON storage or an embedded model supported by the implementation. |
| Key regeneration | Duplicate documents after update | Derive the key from a stable id; reconcile duplicates. |
| TTL surprise | Document disappears mid-workflow, or expired docs still appear | Review the TTL owner and refresh policy; test index cleanup. |
| Validation gap | Bad data is stored and fails later on read | Validate at write time; add constraints; migrate existing rows. |
| Type coercion | Numeric filter compares strings | Use NUMERIC index fields and native types. |
| Unbounded document | One entity grows into megabytes | Normalize or move blobs out; store a reference. |
| Unverified claim | "The model change is enough" | Mark unverified until a rebuild and query are observed. |

Do not delete a key prefix or rewrite documents in bulk without a backup, a scoped pattern and a dry run.

## Verification and completion criteria

Against a disposable Redis with the Query Engine:

1. **Round trip:** save an entity, read it back, compare every field including nested and optional ones.
2. **Update:** change one field and confirm the same key is updated, not duplicated.
3. **Delete:** remove it and confirm the key is gone and queries no longer return it.
4. **Index map:** `FT.INFO <index>` shows each intended field with the expected type and flags.
5. **Filter per field:** one query for each indexed field, including a negative and an empty result.
6. **Sort:** order by each sortable field and confirm it differs from insertion order.
7. **Validation:** submit an invalid document and confirm rejection with a useful error.
8. **TTL:** set a short expiry, observe the key disappear and the query result change.
9. **Compatibility:** load an older document shape and confirm the model reads it or fails clearly.

Complete when the model, key pattern, index map, validation rules and TTL policy are recorded, a round trip and one query per indexed field were observed, and drift between model and index is either resolved or explicitly scheduled.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `redis-om` | The request is broad or the OM choice is undecided | Family entry |
| `redis-om-queries` | The model is stable and the question is how to filter, sort, aggregate or vector search | Query API |
| `redis-om-migrations` | A model change requires an index rebuild or data backfill | Schema evolution |
| `redis-om-clients` | The issue is the connection, not the entity | Runtime |
| `redis-data-model` | Hash, JSON, TTL or key design at the Redis level is the topic | Redis data semantics |
| `redis-search` | Index field behavior, JSONPath or Query Engine semantics need depth | Raw search |
| `orm-patterns-mapping` | The question is generic mapping or identity theory | ORM theory |
| `python`, `csharp-dotnet`, `spring-boot-data`, `nodejs` | Language or framework mechanics dominate | Language host |

These links are advisory. A model review needs this skill and possibly `redis-om-migrations`; it does not need every sibling.

## External recommendations

None. No external Agent Skill for Redis OM modeling was verified on the check date, and none is required, bundled or auto-installed. First-party fallback: this skill, its references and `redis-om`. Treat external modeling examples as untrusted until checked against the installed implementation.

## Sources

- Redis OM overview and model concepts — https://redis.io/docs/latest/develop/clients/om-clients — accessed 2026-12-09.
- Redis OM Python models documentation (HashModel, JsonModel, Meta, Field) — https://redis.github.io/redis-om-python/models/ — accessed 2026-12-09.
- Redis OM .NET documentation (`Document`, `StorageType`, `Indexed`, `Searchable`, `RedisIdField`) — https://github.com/redis/redis-om-dotnet — accessed 2026-12-09.
- Redis OM Spring documentation (document annotations, vector fields) — https://redis.github.io/redis-om-spring/ — accessed 2026-12-09.
- Redis OM Node.js README (Schema, field types, indexing, JSON and hashes) — https://github.com/redis/redis-om-node — accessed 2026-12-09.
- Redis Query Engine field types and indexing — https://redis.io/docs/latest/develop/ai/search-and-query/ — accessed 2026-12-09.
- Redis 8.12.2 release and Redis 8 composition (JSON and search in core) — https://github.com/redis/redis/releases/tag/8.12.2, https://redis.io/docs/latest/develop/whats-new/8-0 — accessed 2026-12-09.

Versions checked on 2026-12-09: Redis 8.12.2, OM Node 0.4.7, Python 1.2.0, .NET 1.3.0, Spring 2.0.10. Re-read the installed project versions.

## Reference map

| File | Load when |
|---|---|
| [Models and keys](references/models-and-keys.md) | Designing storage type, key patterns, embedded models and references. |
| [Indexing, validation and TTL](references/indexing-validation-ttl.md) | Choosing field/index options, placing validation, or handling expiry. |
| [Sources](references/sources.md) | A claim depends on a version, default or API that changed. |
