# Architecture patterns for application search

Load when comparing database full-text search, dedicated engines, managed services or hybrid retrieval.

## The reference pipeline

```
source of truth ──change capture──▶ transform/enrich ──analyze──▶ index ──alias──▶ query path
                                                                                    │
   client ──▶ parse/normalize ──▶ retrieve (lexical | vector | hybrid) ──▶ filter ──▶ rank ──▶ rerank ──▶ paginate ──▶ render
```

Each arrow is a failure boundary. A design that only describes the happy path is incomplete; name what happens when the index write fails, when the alias points at the wrong index, when the query times out, and when the engine is down.

## Pattern A: database full-text search

Example: PostgreSQL `tsvector` stored in a generated column with a GIN index, queried with `websearch_to_tsquery`, ranked with `ts_rank_cd`, filtered with ordinary `WHERE`, paginated with keyset pagination.

Choose when:

- the corpus and query rate fit the primary database;
- transactional freshness matters (the search result and the row are in the same transaction);
- permissions are already expressed in SQL/RLS;
- the team should not operate another stateful system.

Watch:

- analyzers are configuration-driven dictionaries, not the rich per-field pipelines of dedicated engines;
- ranking is lexical and does not include typo tolerance, facets or fuzzy matching out of the box;
- large GIN indexes and ranking over many matches compete with OLTP traffic;
- `ts_headline` over the original document can be expensive;
- query parsing must be safe: use `websearch_to_tsquery` for raw user input rather than string-building `to_tsquery`.

## Pattern B: dedicated engine, self-hosted

Examples: Elasticsearch/OpenSearch for rich query DSL and analytics, Meilisearch/Typesense for an opinionated typo-tolerant search API.

Choose when you need one or more of: relevance controls, facets, typo tolerance, autocomplete, multi-language analysis, vector/hybrid search, horizontal scale or isolation from OLTP.

The cost is that you now operate a distributed datastore: capacity planning, JVM or memory tuning (engine-dependent), shard and replica strategy, snapshots, upgrades, security, and a synchronization pipeline. Do not choose it for "better search" without naming which of these needs it satisfies.

The Redis Query Engine is an additional shape: search embedded in Redis, where the index and the cached data share one deployment. It is attractive when Redis is already operated; route index and query work to `redis-search`.

## Pattern C: managed search service

Choose when the capability is needed but a search-operations team is not available, and residency/cost/latency constraints allow it. Verify the exact engine and version offered: managed services lag upstream releases, restrict plugins and settings, and may expose a different query API. Do not assume a feature from the latest docs exists on the managed version.

## Pattern D: vector or hybrid retrieval

Choose when semantic similarity is a real requirement (paraphrase, long documents, multimodal) in addition to lexical matching. Design it explicitly:

- **Embedding lifecycle**: which model and version produced each vector, how documents are re-embedded when the model changes, and how the query is embedded at request time.
- **Storage**: vector index type, dimensions, memory cost, rebuild time.
- **Fusion**: how lexical and vector scores are combined (rank fusion versus normalized score), and which one wins ties.
- **Evaluation**: measures lexical-only, vector-only and hybrid separately so a gain is attributable.
- **Freshness**: embeddings are usually generated asynchronously; the vector index can lag the lexical index.

## Choosing among them

| Requirement | Database FTS | Dedicated engine | Hybrid |
|---|---|---|---|
| Same-transaction freshness | Strong | Weak (eventual) | Weak |
| Rich relevance controls | Weak | Strong | Strong |
| Facets and typo tolerance | Manual | Built-in | Built-in |
| Multi-language analysis | Limited | Strong | Strong |
| Semantic recall | None | Vector feature | Strong |
| Operational cost | Lowest | Highest | Highest |
| Permission filtering | Native (SQL/RLS) | Must be built into query | Must be built into query |

A common migration path is database FTS first, with an explicit trigger that would justify a dedicated engine (for example: "if p95 relevance queries exceed 300 ms or facets become a product requirement"). Writing that trigger down prevents both premature complexity and endless patching of SQL.

## Non-negotiables in any pattern

- The index is derived; the source of truth is not.
- Permissions are enforced in the query, before pagination and facets.
- Index changes are versioned and cut over through an alias, with a rollback path.
- Deletes and permission changes propagate, not just creates and updates.
- A labeled query set exists before ranking is changed.
- Metrics, logs and alerts cover latency, errors, zero results and index lag.
