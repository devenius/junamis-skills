# The four Redis OM implementations

## When to load this reference

Load when translating a concept between languages, judging whether an example applies, or deciding which implementation can carry a feature. Versions were checked on 2026-12-09; re-read the project lockfile.

## Snapshot

| | Node.js | Python | .NET | Spring |
|---|---|---|---|---|
| Package | `redis-om` | `redis-om` | `Redis.OM` | `com.redis.om:redis-om-spring` |
| Version | 0.4.7 | 1.2.0 | 1.3.0 | 2.0.10 |
| Released | 2024-10-24 | 2026-10-01 | 2026-06-18 | 2026-09-01 |
| Underlying client | node-redis (`redis ^4.6.4` pinned) | redis-py | StackExchange.Redis | Spring Data Redis (Lettuce/Jedis) |
| Mapping style | `Schema` + `Repository` | Pydantic v2 `HashModel`/`JsonModel` + `Meta` | Attributes + `RedisConnectionProvider` | Annotations + Spring Data repositories |
| Migration tooling | `createIndex()` | `om migrate`, `om migrate-data` | `IsIndexCurrent` + recreate | Bootstrap index creation |
| Maturity signal | Stale release; repo moved 2025-04-09 | Active; 1.2.0 adds redis-py 8 support | Maintained | Must match the Spring Boot line |

## Node.js (`redis-om`)

- Define a `Schema` with typed fields (`string`, `number`, `boolean`, `date`, `point`, `text`, `embedded`) and mark fields `.indexed()` or `.sortable()`.
- Create a `Repository` from a `Schema` and an existing node-redis client; the client is yours to configure and close.
- Index creation is `repository.createIndex()`; it compares the schema and rebuilds only when it changed.
- Queries are fluent: `.where(field).equals(value).and(...).matches(...)`, then `.return.all()`, `.return.page(offset, count)` or `.first()`.
- TTL is `repository.expire(key, seconds)`.
- Risk: 0.4.7 predates current node-redis majors. Verify type compatibility and reconnect behavior instead of copying new node-redis examples into it.

## Python (`redis-om`)

- Models subclass `HashModel` or `JsonModel`, use Pydantic v2 fields, and configure a `Meta` class with `global_key_prefix`, `model_key_prefix`, `database` and `primary_key_pattern`.
- Primary keys default to ULID; embedded models are Pydantic models, and JSON models carry nested/container data that Hashes flatten poorly.
- `Field(index=True, full_text_search=True, sortable=True, ...)` maps to Query Engine field options; `index=True` on the model indexes every eligible field.
- Queries are Django-like: `Model.find(Model.field == value)`, combined with `&`, `|`, `~`, `%` and `<<`, then `.sort_by(...)`, `.all()`, `.first()` or a page call.
- `model.expire(seconds)` sets TTL.
- Migration is the richest: `om migrate` snapshots and diffs index schema, and `om migrate-data` runs transform migrations with status, dry-run and dependency ordering. Read `om migrate --help` for the installed version rather than trusting a blog.
- Errors include a documented numbered catalog plus Pydantic `ValidationError`.

## .NET (`Redis.OM`)

- Decorate classes with `[Document(StorageType = StorageType.Json | StorageType.Hash)]`, `[RedisIdField]`, `[Indexed]`, `[Searchable]`, `[Vector]`-style attributes, and plain properties for unindexed data.
- `RedisConnectionProvider` wraps a StackExchange.Redis `ConnectionMultiplexer`; inject the multiplexer so the application owns its lifetime.
- `provider.Connection.CreateIndex(typeof(T))` creates the index; `IsIndexCurrent` reports whether the stored schema matches the current model, then you drop and recreate.
- Query with LINQ: `.Where(x => x.Field == value)`, ordering, `Skip`/`Take`, and `Raw(...)` for a filter the LINQ provider cannot express. Aggregations exist but are less complete than raw `FT.AGGREGATE`.
- Migration support is explicitly limited: there is no data-transform tool comparable to Python's. Plan backfills as application jobs.

## Spring (`redis-om-spring`)

- Annotate documents (`@Document`, `@Indexed`, `@Searchable`, `@Vectorize`, `@Id`) and extend Spring Data repository interfaces.
- The version must match the Spring Boot line; 2.0.x targets Spring Boot 4.0.x, 1.1.x targets 3.5.x and 1.0.x targets 3.4.x. A mismatch is a compatibility failure, not a bug to patch around.
- Derived query methods, `Example` queries and `EntityStream` provide fluent access; raw search is available through the stream/Redis API.
- Index creation happens at bootstrap or through repository/index configuration; treat startup as a migration step and guard it in production.
- Connection pooling and timeouts belong to the Spring Data Redis factory (Lettuce or Jedis), not to the OM.

## Porting a concept

| Concept | Node | Python | .NET | Spring |
|---|---|---|---|---|
| Storage type | Schema fields (JSON-oriented; hash support exists) | `HashModel` vs `JsonModel` | `[Document(StorageType=...)]` | Document annotation mapping |
| Index flag | `.indexed()` | `index=True` | `[Indexed]` | `@Indexed` |
| Full text | `text` field | `full_text_search=True` | `[Searchable]` | `@Searchable` |
| Sort | `.sortable()` | `sortable=True` | Sortable index option | Sortable annotation option |
| Primary key | Entity key/id field | ULID by default | `[RedisIdField]` | `@Id` |
| Query | Fluent chain | Django-like expressions | LINQ | Repository/derived/stream |
| TTL | `repository.expire` | `model.expire` | Key expiry command | Spring Data expiry |

Exact method names differ by release. When in doubt, read the installed package source or its API docs, and mark the behavior unverified until a test confirms it.
