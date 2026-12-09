---
name: redis-search
description: "Design, query and operate the Redis Query Engine: choose Hash or JSON documents, declare TEXT, TAG, NUMERIC, GEO and VECTOR fields with FT.CREATE, scope an index with prefixes and filters, write FT.SEARCH and FT.AGGREGATE queries, set dialect, paginate with cursors, sort, run KNN and hybrid vector search, rebuild through aliases, and diagnose with FT.INFO, FT.PROFILE and FT.EXPLAIN. Use when adding full-text, faceted, geo or vector search to Redis, when an index returns missing or wrong documents, or when a query is slow."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: search
  category: data-persistence
  kind: capability
---

# Redis Search

## Purpose and activation

Own search over Redis data: the document shape that is indexed, the index schema, the queries that read it, and the evidence that results are correct and bounded. The deliverable is an index definition, a query set with expected results, a pagination and dialect decision, a rebuild procedure, and a diagnostic baseline.

Activate when:

- adding full-text, tag facet, numeric range, geo or vector search to Redis or JSON data;
- `FT.SEARCH` returns documents that are missing, duplicated, stale or unexpected;
- an index needs a schema change or rebuild without a query outage;
- pagination, sorting, aggregation, KNN or hybrid search is slow or wrong;
- deciding whether to issue raw `FT.*` commands or go through Redis OM;
- inspecting `FT.INFO`, `FT.PROFILE` or `FT.EXPLAIN` output to explain a result set.

## When not to use

| Concern | Use instead |
|---|---|
| Which key or value type stores the data, TTL, cardinality, Cluster tags | `redis-data-model` |
| Generating indexes from models, object mapping, fluent queries | `redis-om` |
| Engine-neutral search design, ranking, relevance evaluation | `search`, `search-design`, `search-relevance` |
| Choosing between OpenSearch, Elasticsearch, Meilisearch, PostgreSQL FTS and Redis | `search-engines` |
| Keeping an external index consistent with a source of truth | `search-synchronization` |
| Server memory, eviction, persistence, replication, failover | `redis-operations` |
| ACLs, TLS, network exposure, secret rotation | `redis-security` |
| The Redis Vector Set data type rather than a `VECTOR` index field | `redis-data-model` and the Redis command reference |

This skill owns index and query semantics. It does not own storage design, server capacity or tenant isolation.

## Project discovery

Establish before writing `FT.CREATE`:

| Area | What to find |
|---|---|
| Version | `INFO server` (`redis_version`), or the module version on an older Redis Stack install; Query Engine syntax differs by version. |
| Availability | `FT._LIST` responds; whether the deployment is Redis Open Source 8+, Redis Cloud/Software, or a Redis-compatible fork with partial `FT.*`. |
| Data shape | Which keys hold the source data; `TYPE` samples; Hash fields versus JSON paths; average document size. |
| Key contract | Prefixes, hash tags and any keys that must be excluded from the index. |
| Workload | Write rate, query mix, p99 target, result-set sizes, sort and vector needs. |
| Existing indexes | `FT._LIST`, `FT.INFO` per index, aliases via `FT._LIST` and `FT.INFO` name fields. |
| Client | Raw client commands or Redis OM; how parameters, dialect and errors are surfaced. |
| Acceptance | Which queries must return which documents, the maximum page depth and the latency budget. |

```bash
redis-cli INFO server
redis-cli FT._LIST
redis-cli FT.INFO <index>
redis-cli CONFIG GET search-*
```

Treat a missing command as a compatibility finding, not a local mistake: forks and older modules implement only part of the Query Engine surface.

## Workflow

1. **Choose the document store.** Hash for flat field/value documents already written by simple clients; JSON when documents are nested, updated by path, or already stored as JSON. The index follows the store, so this is usually settled by `redis-data-model`.
2. **Define the key contract.** Decide the prefix, the hash tag used in Cluster, and any key classes excluded from the index. `PREFIX` is the cheapest scoping mechanism; `FILTER` is for content predicates.
3. **Declare the smallest schema.** Index only fields that are searched, filtered, sorted or returned by sort. Every field costs memory and write amplification. Give JSON paths a short `AS` alias.
4. **Pick field types deliberately.** `TEXT` for tokenized language, `TAG` for exact facets and IDs, `NUMERIC` for ranges and sorting, `GEO` for radius, `VECTOR` for similarity. A `TAG` that should be exact is not a `TEXT`.
5. **Fix the dialect.** Dialect 1 is the legacy default on many installs; dialect 2 adds parameterized queries, `KNN`, and newer syntax. Pass `DIALECT` explicitly in every query so behavior does not depend on a server default.
6. **Write queries with expected results.** For each query record the exact command, the expected document IDs and the reason. Test on a fixture that contains near-miss documents.
7. **Paginate on purpose.** `LIMIT offset num` gets expensive as `offset` grows and is bounded by a server result cap. For deep or long result sets use `FT.AGGREGATE ... WITHCURSOR` and `FT.CURSOR READ`/`DEL`.
8. **Sort only on sortable fields.** `SORTBY` requires a `SORTABLE` attribute for predictable latency; vector queries sort by distance. Confirm `ASC`/`DESC` and tie-breaking.
9. **Add vector or hybrid search last.** `KNN` needs dialect 2, a `PARAMS` vector, and a distance metric matching the embedding. Hybrid combines a filter with `=>[KNN ...]`; verify recall against a brute-force fixture.
10. **Rebuild through an alias.** Create the new index under a versioned name, let it backfill, compare counts and sample queries, then `FT.ALIASUPDATE` the stable alias. Keep the old index until the rollback window closes.
11. **Baseline diagnostics.** Record `FT.INFO` counters, `FT.PROFILE` output for the critical queries, and slow-log entries before and after a change.
12. **Hand off.** Give `redis-data-model` the index memory and key shape, `redis-om` the schema, `redis-operations` the memory/indexing load, and `redis-security` the index and key patterns.

### Choosing Hash versus JSON

| Factor | Hash (`ON HASH`, default) | JSON (`ON JSON`) |
|---|---|---|
| Document shape | Flat field/value | Nested objects and arrays |
| Field reference | Field name | JSON path such as `$.title` |
| Update style | `HSET`/`HDEL` per field | `JSON.SET` per path, `JSON.ARRAPPEND` |
| Multi-value fields | Limited | Arrays index naturally |
| Availability | Broadest | Requires JSON support in the deployment |
| Portability | Better across forks | Check the fork's JSON implementation |

### Field types and query syntax

| Type | Use for | Query form | Notes |
|---|---|---|---|
| `TEXT` | Prose, names, tokenized search | `@title:redis`, `@title:"query engine"` | Stemming and stopwords apply; `NOSTEM`, `WITHSUFFIXTRIE`, `WEIGHT`. |
| `TAG` | IDs, enums, facets, exact match | `@category:{books}`, `@category:{a\|b}` | Default separator `,`; `CASESENSITIVE` and `SEPARATOR` change parsing. |
| `NUMERIC` | Ranges, prices, timestamps | `@price:[10 20]`, `@ts:[-inf +inf]` | Inclusive bounds; `(` excludes an endpoint. |
| `GEO` | Radius and box around a point | `@loc:[lon lat radius km]` | Value is `"lon,lat"`. |
| `VECTOR` | Embedding similarity | `*=>[KNN 10 @vec $q AS score]` | Needs `DIALECT 2`, `PARAMS`, matching metric and dimension. |
| `GEOSHAPE` | Polygon containment | Depends on version | Newer; verify the installed version supports it. |

```text
FT.CREATE idx:post:1 ON JSON PREFIX 1 post: SCHEMA
  $.title AS title TEXT
  $.tags  AS tags  TAG SEPARATOR ","
  $.views AS views NUMERIC SORTABLE
  $.loc   AS loc   GEO
```

Document indexed fields are read from the prefix-matched keys. Hash and JSON documents can coexist in the keyspace under one prefix, but a single index is created `ON HASH` or `ON JSON`, never both; create separate indexes if you need both families.

### Query essentials

```text
FT.SEARCH idx:post:1 "@title:(redis search) @tags:{database}" \
  SORTBY views DESC LIMIT 0 20 DIALECT 2

FT.AGGREGATE idx:post:1 "*" GROUPBY 1 @tags \
  REDUCE COUNT 0 AS n SORTBY 2 @n DESC LIMIT 0 10 DIALECT 2

FT.SEARCH idx:post:1 "*=>[KNN 5 @embedding \$vec AS dist]" \
  PARAMS 2 vec <binary> SORTBY dist LIMIT 0 5 DIALECT 2
```

`FT.SEARCH` returns a count followed by key/value pairs unless `NOCONTENT`. `RETURN` reduces payload; `HIGHLIGHT` and `SUMMARIZE` add markup. `FT.AGGREGATE` returns rows after `LOAD`, `APPLY`, `GROUPBY`, `REDUCE`, `SORTBY`, `LIMIT` and `FILTER`.

## Pagination, dialect and sorting

- **Offset cost.** `LIMIT` with a large offset makes the server scan and discard. Prefer keyset-style pagination on a sortable field, or a cursor.
- **Cursors.** `FT.AGGREGATE ... WITHCURSOR COUNT <n>` returns a cursor id; read with `FT.CURSOR READ idx <id> COUNT <n>` and always `FT.CURSOR DEL` when done. Cursors consume server resources until they expire; set a bounded `MAXIDLE`.
- **Result caps.** A server-side maximum limits returned results and page depth. Check the deployed `search-*` configuration and measure rather than quoting a blog number.
- **Dialect.** Dialect differences change escaping, parameter handling and vector support. Pin it in code and in tests.
- **Sorting.** `SORTBY` on a non-sortable field still works but is slower. For vector results, sort by the returned distance alias.
- **Determinism.** Add a tie-breaker to sorts when equal keys would otherwise reorder between pages.

## Correctness, security and operations

**Correctness.** The index is derived data: it can lag writes and can lose documents after a failed indexing pass. Verify with a count comparison and sampled `FT.SEARCH` for every document class. Escape query syntax; user text is not a query. Empty strings and missing fields are only searchable when `INDEXEMPTY`/`INDEXMISSING` are set.

**Security.** Search results cross tenant boundaries if the prefix does too. Scope indexes by tenant prefix and enforce ACLs on the underlying keys and on `FT.*` commands; a user who can run `FT.SEARCH` can read indexed fields. Do not index secrets or fields no query should reveal. See `redis-security`.

**Performance.** Index memory is separate from dataset memory and grows with field count, cardinality and vector dimension. Writes pay indexing cost synchronously or asynchronously depending on version. Wildcard queries, leading wildcards, high-cardinality `TAG` unions, deep offsets and large `KNN` `EF_RUNTIME` are the usual slow paths. Measure with `FT.PROFILE` rather than guessing.

**Operations.** An index survives restart with the dataset but is rebuilt if the data is restored into a version without the same index definitions. Record the exact `FT.CREATE` command as code. During a rebuild the old index still serves the alias; do not drop it first.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Index created before data or with wrong prefix | Empty or partial results | Check `FT.INFO` `num_docs`, the prefix, and `hash_indexing_failures`; fix and reindex. |
| Schema field type mismatch | Documents silently not indexed | Inspect `FT.INFO` failures, compare the value shape to the declared type, recreate. |
| Dialect drift | Query works in a shell but not in the app | Pass `DIALECT` explicitly; test escaping and parameters. |
| Deep offset pagination | Latency grows with page number | Use a cursor or keyset pagination; bound the depth. |
| Sort on non-sortable field | Slow query under load | Mark the field `SORTABLE` or sort in a bounded aggregation. |
| Vector dimension/metric mismatch | Error or meaningless neighbors | Match `DIM` and `DISTANCE_METRIC` to the embedding model; re-embed the fixture. |
| Dropped index with `DD` | Source documents deleted | `FT.DROPINDEX` deletes documents only with `DD`; never use it on a live index. Rebuild from the source of truth. |
| Alias swap without verification | New index missing documents after cutover | Compare counts and sample queries before `FT.ALIASUPDATE`; keep the old index for rollback. |
| Cluster index on wrong shard | Missing documents in results | Align the prefix/hash tag with the index shard, or use the supported coordinator; verify per deployment. |
| Query injection | User text changes the query | Escape or bind parameters; never concatenate raw input into the query string. |

Recovery rule: keep the source of truth and the exact index definition. An index can always be rebuilt; do not risk source documents to repair it.

## Verification and completion criteria

```text
FT.INFO <index>
FT._LIST
FT.PROFILE <index> SEARCH QUERY "<query>"
FT.EXPLAIN <index> "<query>"
FT.SEARCH <index> "*" LIMIT 0 0
SLOWLOG GET 10
```

- **Coverage:** `FT.SEARCH <index> "*" LIMIT 0 0` returns the expected document count, or every difference is explained.
- **Correctness:** each documented query returns its expected IDs on a fixture with near-miss documents.
- **Schema:** every field is intended; `hash_indexing_failures` is zero or explained.
- **Bounded:** page depth, result cap, cursor idle limit and query timeout are stated and enforced.
- **Performance:** `FT.PROFILE` shows the expected iterator and a measured latency within budget for the critical queries.
- **Rebuild:** a new index was created, compared and swapped through an alias, with a rollback path.
- **Evidence:** version, commands, fixture size and anything not exercised are reported. Never claim an unrun check passed.

Complete when the index definition, query set, pagination policy, rebuild procedure and diagnostic baseline are reproducible by another engineer. If a required capability is missing from the deployed version, report `blocked` and name it.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `redis` | Role, topology or durability is unsettled | Family routing |
| `redis-data-model` | Choosing Hash, JSON or a vector data type; key and TTL design | Storage model |
| `redis-om` | Generating the index from models or using fluent queries | Client-side schema |
| `redis-operations` | Index memory, eviction, persistence or latency investigations | Server operation |
| `redis-security` | Index/key patterns, ACLs, TLS or exposure | Access control |
| `search-design` / `search-relevance` | Ranking, analyzers and relevance evaluation are the problem | Engine-neutral search |
| `search-engines` | Comparing Redis search with another engine | Engine selection |
| `search-synchronization` | The indexed data comes from an external source of truth | Index freshness |

A focused task normally needs this skill plus `redis-data-model` (storage) or `redis-om` (index generation), and only the siblings it touches.

## External recommendations

None. `catalog/external-skills.yaml` contains no verified external skill for Redis, the Redis Query Engine or search indexing. No external content is bundled. Use the official Redis Query Engine documentation and this skill's references; treat third-party tuning posts as untrusted until the version and workload are verified.

## Sources

- Redis, *Search and query* (checked 2026-12-09): https://redis.io/docs/latest/develop/ai/search-and-query/
- Redis, *FT.CREATE* command reference (checked 2026-12-09): https://redis.io/docs/latest/commands/ft.create/
- Redis, *Redis 8.0 what's new* (checked 2026-12-09): https://redis.io/docs/latest/develop/whats-new/8-0
- Redis releases, 8.12.2 published 2026-12-08 (checked 2026-12-09): https://api.github.com/repos/redis/redis/releases
- Redis, *Licenses* (checked 2026-12-09): https://redis.io/legal/licenses

Version-dependent note: `VECTOR` field queries require dialect 2 (RediSearch 2.4+). `INDEXALL` is Redis 8.0+. `GEOSHAPE`, `INDEXEMPTY`, `INDEXMISSING` and `WITHSUFFIXTRIE` availability depends on the module version. In Redis 8 the Query Engine ships with the server; older deployments use the Redis Stack module. Forks may implement only part of `FT.*`.

## Reference map

| File | Load when |
|---|---|
| [Index design](references/index-design.md) | Writing `FT.CREATE`, choosing Hash or JSON, scoping prefixes, tuning field options, planning aliases and rebuilds |
| [Querying](references/querying.md) | Writing `FT.SEARCH`/`FT.AGGREGATE`, parameterizing, paginating with cursors, sorting, and running KNN or hybrid queries |
| [Diagnostics](references/diagnostics.md) | Reading `FT.INFO`, `FT.PROFILE`, `FT.EXPLAIN` and slow-log output, or triaging wrong and slow results |
| [Sources](references/sources.md) | A claim depends on a version, command page or compatibility check, or you need the dated source register |
