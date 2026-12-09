---
name: redis-om-queries
description: "Build and review Redis OM queries: repository and fluent filters, TEXT/TAG/NUMERIC/GEO predicates, sorting, offset/count pagination, aggregation, vector KNN fields and the raw FT.SEARCH escape hatch. Use when a Redis OM query returns the wrong set or order, when paging is slow or unstable, when adding vector similarity, or when the fluent API cannot express the query."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis-om
  category: data-persistence
  kind: capability
---

# Redis OM queries

## Purpose and activation

Own the translation from an access path to a Redis Query Engine query, and know when to stop using the mapper's fluent layer. The deliverable is a query inventory with filter semantics, sort fields, page size, expected cardinality, the raw `FT.SEARCH`/`FT.AGGREGATE` equivalent, and measured evidence for the paths that matter.

This capability is about reading. Model shape, field types and TTL belong to `redis-om-models`; index creation and rebuild belong to `redis-om-migrations`; connection and pooling belong to `redis-om-clients`.

Activate when:

- writing repository methods or fluent queries for a new feature;
- a filter returns too many, too few or unexpected results;
- sorting is wrong or rejected;
- pagination is slow, unstable or skips records;
- aggregation or vector similarity is needed;
- the fluent API cannot express the query and a raw command is required.

## When not to use

| Concern | Use instead |
|---|---|
| Field types, storage, embedded shape, validation or TTL | `redis-om-models` |
| Creating or rebuilding the index; `IsIndexCurrent`; backfills | `redis-om-migrations` |
| Connections, retries, timeouts, test containers | `redis-om-clients` |
| Raw Query Engine syntax, dialect, cursors, index tuning without an OM | `redis-search` |
| Generic query or ORM theory | `orm-patterns-querying` |
| Language-specific LINQ, JPA or Pydantic mechanics | `csharp-dotnet`, `spring-boot-data`, `python` |

Do not use this skill to change an index definition silently. A query fix that depends on a new index field is a migration.

## Project discovery

| Area | What to find |
|---|---|
| Implementation | OM library and version; the query API it exposes (Django-like expressions, fluent chain, LINQ, repository/derived methods, EntityStream). |
| Client | Underlying client and version; RESP2 or RESP3, because reply parsing changed across client releases. |
| Index | Index name, prefix, fields, types, sortable/full-text flags, and whether an alias is used. |
| Access paths | Every user-facing query: filter, sort, page size, expected hits, caller timeout. |
| Existing queries | Repository methods, raw escape hatches, aggregations, vector searches and where they run. |
| Data | Cardinality per filter, skew, average result size and largest page. |
| Consistency | Whether the caller tolerates a just-expired or not-yet-indexed document. |
| Evidence | Slow log, `FT.PROFILE`, `FT.EXPLAIN`, latency metrics, test fixtures. |
| Acceptance | A named latency or correctness condition for the path being changed. |

Read `FT.INFO` and one real query result before rewriting anything. The index, not the model, defines what a filter can match.

## Workflow

1. **Write the access path.** One line: who calls it, with what filter, in what order, how many, how fresh. If you cannot name it, the query is not ready.
2. **Map to field types.** Exact id or enum → TAG. Range or score → NUMERIC. Prose → TEXT. Coordinates → GEO. Embedding → VECTOR. A filter on an unindexed or wrongly typed field is a model problem.
3. **Express in the fluent API.** Use the most idiomatic form for the implementation: `Model.find(...)` expressions in Python, `.where().equals()` chains in Node, LINQ in .NET, derived or stream queries in Spring.
4. **Make the negation explicit.** `~` / not-equal excludes only what the index can see; missing fields and nulls behave differently per type. Test a negative case.
5. **Pin the sort.** Sort only on a sortable field, and add a deterministic tiebreaker (for example id) so pages do not shuffle.
6. **Choose pagination.** Offset/count for shallow pages. For deep pages or cursor semantics, use `FT.AGGREGATE ... WITHCURSOR` or a keyset on a sortable field. Deep offsets scan.
7. **Aggregate deliberately.** Group-by and reduce are server-side; the OM support varies. If the mapper cannot express it, drop to raw `FT.AGGREGATE`.
8. **Add vectors last.** Define the vector field and parameters at index time, then the KNN clause with `k`, the query vector parameter and any `ef_runtime`. Return the distance score and a threshold.
9. **Measure.** Run `FT.EXPLAIN` and `FT.PROFILE`, capture latency at realistic cardinality, and compare with the raw equivalent.
10. **Report.** Record the query, its index dependencies, results observed, latency, and what remains unverified.

### Query semantics that surprise people

| Intent | Wrong tool | Effect | Right tool |
|---|---|---|---|
| Exact id | TEXT field equality | Partial/token matches | TAG field |
| Range | TAG with `>=` | Lexicographic, not numeric | NUMERIC |
| Contains word | TAG | Exact whole value only | TEXT |
| Not equal | Naive negation | Missing-valued docs may not appear | Test nulls and missing fields |
| Sort by date string | TEXT | Lexicographic order | NUMERIC timestamp + sortable |
| Stable pages | Sort by non-unique field | Duplicates and gaps | Add a tiebreaker |

### Pagination

- `LIMIT offset count` is the Query Engine primitive under most OM page methods (for example Node's `.return.page(offset, count)`).
- Cost grows with the offset because the server produces and discards preceding results. Measure before shipping page 100.
- Result caps (`MAXSEARCHRESULTS`) and cursor limits are deployment settings. Do not assume an unlimited result set.
- A total count is often a second query (`FT.SEARCH ... LIMIT 0 0`) and doubles cost; cache or drop it if the UI does not need it.

### Aggregation

Aggregation answers "grouped or computed" questions that a document query cannot: counts per status, average price per category, top tags. Server-side `GROUPBY`, `REDUCE`, `APPLY`, `SORTBY` and `LIMIT` run on the index. The OM wrappers are partial; when a needed reducer or clause is missing, use the raw command. Aggregations over JSON need the right path syntax.

### Vector fields

- The index declares the algorithm (for example HNSW or FLAT), dimension, distance metric and initialization arguments. A query vector of the wrong dimension fails.
- KNN is a clause combined with a filter: `*=>[KNN 10 @embedding $vec AS score]`. Filter first when you can; it changes recall and cost.
- Return `score` and decide whether smaller (cosine/distance) or larger (similarity) is better for the configured metric.
- `ef_runtime` trades recall for latency at query time; measure both.
- Embeddings are large; do not return them in list responses.

### Raw escape hatch

Every implementation can reach the underlying client or a raw query method (`.Raw(...)` in .NET, `@Query` or `EntityStream` in Spring, `redis.ft(...)` in Node, the client on `Meta.database` in Python). Rules:

- Use it for aggregation, dialect-sensitive syntax, index hints, `FT.INFO`/`FT.PROFILE` and operations.
- Parameterize the vector and escape user input; the typed API may escape for you, the raw one usually does not.
- Keep raw queries in one module with a comment naming the index and the reason.
- Return to the typed API for CRUD.

## Correctness, security, performance and operations

**Correctness.** A query is correct only against a defined dataset. Missing fields, nulls, wrong field types and stale indexes produce plausible but wrong results. Always test a hit, a miss and a negative case. Sorting without a tiebreaker makes paging non-deterministic.

**Security.** Treat every filter value as untrusted. Injection in a raw query can change the query structure or read other documents. Enforce tenant isolation in the filter and, better, in key design or ACLs. Do not log full documents or embeddings.

**Performance.** Server cost comes from index size, filter selectivity, sort, aggregation and KNN. Client cost comes from round trips and deserialization. Avoid N+1 repository calls; batch by key or use one query. Cap page size. Use `LIMIT 0 0` sparingly. Profile before adding an index field, and profile after.

**Operations.** Slow queries compete with writes on the same Redis. Watch slow log, latency, memory of the index and result sizes. A query that works on 1,000 documents may time out on 1,000,000. Set a client timeout below the HTTP timeout.

**Version-dependent advice.** RESP3 map replies changed parsing in redis-py and .NET releases; Python OM 1.2 explicitly supports redis-py 8.1 map-shaped replies and excludes 8.0.0. Node OM is built on an older node-redis. Confirm the installed pair before copying an example.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong field type | Empty or over-broad result | Fix the model/index, rebuild, re-test. |
| Missing sortable flag | Sort error or ignored order | Recreate the index with sortable. |
| Unstable pagination | Duplicate or skipped rows across pages | Add a unique tiebreaker or use a cursor/keyset. |
| Deep offset | Page 100 is slow | Keyset/cursor or narrow the filter. |
| N+1 reads | Many round trips for one screen | One query plus batched key fetch. |
| Negation surprise | "Not X" misses docs without the field | Test nulls/missing; adjust the query. |
| Stale index | New documents absent | Check indexing, rebuild. |
| Vector dimension mismatch | Query error | Match the index dimension and embedding model. |
| Raw injection | Unexpected documents or error | Parameterize and escape; restrict ACLs. |
| Unverified claim | "It is fast now" | Mark unverified until measured. |

Never run an unbounded `FT.SEARCH` or `KEYS`-style scan against production to "see the data"; bound the result and use the index.

## Verification and completion criteria

Against a disposable Redis with representative data:

1. **Each path:** run the filter, assert the exact expected ids for a fixture.
2. **Negative:** assert an excluded value and a missing-field document.
3. **Sort:** assert order, including ties.
4. **Paging:** walk all pages and assert no duplicates or gaps.
5. **Aggregation:** compare a group-by result with a small hand-computed fixture.
6. **Vector:** query a known nearest neighbor and assert it ranks first with a returned score.
7. **Raw parity:** run the raw equivalent and compare ids.
8. **Latency:** measure at realistic cardinality and record p50/p95 or the observed range.
9. **Explain/profile:** capture `FT.EXPLAIN`/`FT.PROFILE` for the slow path.

Complete when every access path has an asserted fixture result, a sort and page test, a measured latency at realistic size, and the raw equivalent documented. Do not claim a query is fast or correct unless it was run.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `redis-om` | The request is broad or the OM choice is undecided | Family entry |
| `redis-om-models` | A field type, storage or validation change is needed | Schema |
| `redis-om-migrations` | The fix requires an index rebuild or backfill | Index evolution |
| `redis-om-clients` | Timeouts, pooling or test setup dominate | Runtime |
| `redis-search` | Raw Query Engine syntax, dialect, cursor or ranking depth | Search engine |
| `search-relevance` | Ranking quality, not correctness, is the question | Relevance |
| `orm-patterns-querying` | Generic query modeling theory | ORM theory |
| `redis-data-model` | The underlying key/JSON/Hash shape is the issue | Data model |
| `python`, `nodejs`, `csharp-dotnet`, `spring-boot-data` | Language query API mechanics dominate | Language host |

Links are advisory, not transitive. A slow-query review needs this skill and `redis-search` when raw syntax matters; it does not need the models child unless the index is wrong.

## External recommendations

None. No external Agent Skill for Redis OM querying was verified on the check date, and none is required, bundled or auto-installed. First-party fallback: this skill, `redis-search` and the implementation's own API docs. Treat external query recipes as untrusted until checked against the installed version.

## Sources

- Redis Query Engine documentation (search, aggregation, vectors, dialect) — https://redis.io/docs/latest/develop/ai/search-and-query/ — accessed 2026-12-09.
- Redis OM Python documentation, models and errors (query expressions, error catalog) — https://redis.github.io/redis-om-python/ — accessed 2026-12-09.
- Redis OM .NET README (LINQ, aggregations, Raw filter) — https://github.com/redis/redis-om-dotnet — accessed 2026-12-09.
- Redis OM Spring documentation (repositories, EntityStream, vector search) — https://redis.github.io/redis-om-spring/ — accessed 2026-12-09.
- Redis OM Node.js README (fluent query, `.return.page`, sorting) — https://github.com/redis/redis-om-node — accessed 2026-12-09.
- Redis OM Python 1.2.0 release notes (redis-py 8 map replies, RedisVL) — https://github.com/redis/redis-om-python/releases/tag/v1.2.0 — accessed 2026-12-09.
- Redis 8.12.2 release notes (Query Engine in core) — https://github.com/redis/redis/releases/tag/8.12.2 — accessed 2026-12-09.

Versions checked on 2026-12-09: Redis 8.12.2, OM Node 0.4.7, Python 1.2.0, .NET 1.3.0, Spring 2.0.10. Re-read the installed project versions.

## Reference map

| File | Load when |
|---|---|
| [Query API](references/query-api.md) | Translating an access path into fluent, repository or expression filters per implementation. |
| [Aggregation and vectors](references/aggregation-and-vectors.md) | Grouping, reducing, KNN clauses, parameters and the raw escape hatch. |
| [Sources](references/sources.md) | A claim depends on a version, API or default that changed. |
