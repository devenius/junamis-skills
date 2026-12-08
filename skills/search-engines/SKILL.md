---
name: search-engines
description: "Use when choosing or comparing a search engine (Elasticsearch, OpenSearch, Meilisearch, Typesense or PostgreSQL full-text search) or when operational behavior differs between them: analysis, relevance features, facets, typo tolerance, vector search, multi-tenancy, scaling, resource model, upgrades and managed-service limits. Produces a decision tied to the installed versions and the actual workload, not a feature-list comparison."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: search
  category: data-persistence
  kind: capability
---

# Search engines

## Purpose and activation

Select or evaluate a search engine against a concrete workload, and explain the operational consequences of the choice. The engines overlap on "full-text search" and differ sharply on analysis depth, relevance controls, defaults, scaling model, resource footprint, tenancy and what the team must operate.

Activate when:

- choosing between PostgreSQL full-text search, Elasticsearch, OpenSearch, Meilisearch and Typesense (or a managed variant);
- an existing engine is being reconsidered because of cost, scale, relevance or operational burden;
- the same feature behaves differently across engines or versions and you must reconcile it;
- sizing, sharding, replicas, upgrades, backups or cluster topology for a search engine are in scope;
- vector or hybrid search support is part of the decision.

## When not to use

- **The engine is already chosen and healthy, and the issue is mapping or analyzers**: use `search-design`.
- **The engine is chosen and the issue is ranking quality**: use `search-relevance`.
- **The engine is chosen and the index is stale**: use `search-synchronization`.
- **Generic persistence or database engine choice** outside search: use `database`.
- **Cluster infrastructure (Kubernetes, networking, TLS)**: use `kubernetes` / `networking` / `security`; this skill covers search-engine-specific operation.
- **Provider billing or cloud account setup**: use the relevant cloud skill.

## Project discovery

Do not compare engines from memory. Establish the workload and the installed versions.

| Area | Evidence to collect |
|---|---|
| Current engine and version | Server version endpoint, manifest, managed console. Current anchors on 2026-12-08: Elasticsearch 9.6, OpenSearch 3.10 (2.19 maintenance), Meilisearch 1.60, Typesense 30.2, PostgreSQL 19. |
| Client | SDK and major version; some APIs are server-only or client-lagged. |
| Corpus | Document count, bytes, growth, languages, attachments, update rate. |
| Query workload | Queries per second, peak, query mix, required latency p50/p95/p99, timeout budget. |
| Feature needs | Typo tolerance, synonyms, facets, highlighting, autocomplete, geosearch, vector/hybrid, aggregations, multi-tenancy, document-level security. |
| Consistency | Maximum acceptable index lag; read-your-writes requirement. |
| Permissions | Tenant isolation, per-document ACLs, scoped keys, row-level security availability. |
| Ops capacity | Who runs it, on-call, upgrade cadence, backup/restore expectations, cost ceiling. |
| Constraints | Data residency, license/distribution terms, managed service availability, air-gapped or offline requirements. |
| Acceptance | Measurable: "p95 < 200 ms at 200 QPS on 5M documents with facets", "tenant isolation proven", "one engineer can operate it". |

## Workflow

1. **Write the workload contract.** Corpus size, QPS, latency target, freshness target, feature list, tenancy, and the acceptable operational burden. Without it, the comparison is a preference.
2. **Shortlist by hard constraints.** Data residency, license, managed availability, language support, and whether the team can operate a JVM cluster or a distributed system at all.
3. **Score the feature gaps that matter.** Use the comparison table below, but only for features in the contract. Ignore features you will not build.
4. **Prototype on real data.** Load a representative sample, run the real query set, and measure latency and relevance. Benchmarks from vendors do not transfer.
5. **Estimate operations.** Storage (including replicas and headroom), memory model, backup/restore, upgrade path, monitoring, and the people cost.
6. **Decide and record.** State the choice, the runner-up, the reasons, and the trigger that would reopen the decision.
7. **Plan the migration or adoption.** Index creation, dual-write or backfill, cutover, rollback, and how relevance is compared across engines.
8. **Verify.** Measure the acceptance checks on a production-shaped environment; report what was not tested.

## Comparison (verify against installed versions)

| Dimension | PostgreSQL FTS | Elasticsearch / OpenSearch | Meilisearch | Typesense |
|---|---|---|---|---|
| Deployment | Part of the database | Distributed cluster (JVM); managed widely | Single binary; cloud/enterprise for scaling | Single binary; Raft-based HA cluster |
| Analysis | Configurations and dictionaries | Rich analyzer/tokenizer/filter pipelines | Opinionated tokenizer, stop words, synonyms, language settings | Schema-level token separators, stemming, stop words |
| Relevance controls | `ts_rank` / `ts_rank_cd`, weights, normalization | Query DSL, boosts, functions, rescore, rank fusion | Ranking rules (words, typo, proximity, attribute, sort, position, exactness) | Text match score, typo/prefix/drop thresholds, curation |
| Typo tolerance | Not built in (needs `pg_trgm` or custom) | Fuzzy queries, configurable | Built in and configurable | Built in with `num_typos`, length thresholds |
| Facets | SQL `GROUP BY` | Aggregations | Facets over filterable attributes | Facets over `facet` fields |
| Autocomplete | Prefix `:*` or trigram | Completion/edge n-grams/search-as-you-type | Prefix search | Prefix on last token |
| Vector search | Extension-dependent (e.g., pgvector, not core FTS) | Native vector fields in current releases | Built-in embedders and hybrid search | Built-in vector/hybrid search |
| Multi-tenancy | Schemas, RLS, tenant column | Indices, routing, aliases, document-level security | Indexes, tenant tokens/scoped keys (verify current) | Collections, scoped API keys embedding filters |
| Scaling | Vertical + read replicas | Horizontal shards/replicas | Vertical; sharding/replication in cloud/enterprise | Vertical + HA replicas |
| Consistency | Transactional | Near-real-time (refresh interval) | Asynchronous task queue | Near-real-time |
| Operational burden | Lowest (reuses DB ops) | Highest (cluster, JVM, shards, upgrades) | Low | Low–moderate |

Notes: this is a shape, not a specification. Defaults and available features change by major; Meilisearch and Typesense in particular iterate quickly. Confirm each row on the installed version before relying on it.

## Sizing and operations

- **Elasticsearch/OpenSearch**: plan heap, shard count, replicas and disk before ingesting. Heap is a fraction of RAM (commonly around half, with compressed ordinary object pointers up to roughly 31 GB; verify against current guidance), shards have per-shard overhead, and merges consume disk and I/O. Refresh interval trades freshness for indexing throughput. Snapshots are mandatory before upgrades and reindexes. Verify the exact version's supported upgrade path.
- **Meilisearch**: a single binary with memory-mapped storage; capacity is dominated by dataset size and memory. Indexing is asynchronous through a task queue, and many setting changes trigger reindexing. Horizontal scaling is a cloud/enterprise concern; verify what the installed edition supports.
- **Typesense**: an in-memory index, so the working set must fit RAM; RocksDB backs storage and has tunable parameters. HA uses a Raft-style cluster. Verify the server's limits and the per-page cap.
- **PostgreSQL FTS**: no new service, but GIN index size, ranking cost and OLTP contention are real. Use generated `tsvector` columns, a GIN index, `websearch_to_tsquery` for raw input, and measure the query plan like any other SQL.

## Version-dependent behavior to check explicitly

- Elasticsearch majors: query DSL deprecations, vector field types, security defaults, license/distribution terms.
- OpenSearch 2.x versus 3.x: plugin availability, security defaults, vector/k-NN features, breaking changes.
- Meilisearch 1.x: ranking rules, setting names, experimental features, task queue semantics; settings changes may force reindexing.
- Typesense 26+ (new whole-number versioning) and 30.x: API changes for synonyms/curations (moved to top-level sets in 30.0), pagination behavior.
- PostgreSQL majors: FTS functions, ranking, supported versions (15–19 on 2026-12-08).

Never assume the newest version is installed. Read the deployed version and its own documentation.

## Correctness, security and operations

- **Engine choice is not only latency.** Operability, tenancy isolation, backup/restore and upgrade risk dominate over time.
- **Do not assume API compatibility across engines.** Elasticsearch and OpenSearch diverged; Meilisearch and Typesense have their own DSL. Query code is engine-specific.
- **Security defaults differ.** Authentication and TLS may be enabled by default in one engine and not another. Verify before exposing anything.
- **Multi-tenancy is a design decision.** Filters, scoped keys, document-level security and index-per-tenant have different failure modes; see `search-design`.
- **Cost includes replicas and headroom.** A three-node cluster with replicas can be several times the raw document size.
- **License and distribution terms differ and change.** Verify them for the exact version instead of assuming.

## Failure modes and recovery

- **Choosing by benchmark or popularity.** The engine does not fit the workload or the team. Recovery: return to the workload contract and prototype on real data.
- **Ignoring operational capacity.** A distributed cluster is adopted by a team that cannot run it. Recovery: managed service or a simpler engine.
- **Version mismatch between docs and deployment.** A recommended API does not exist on the installed version. Recovery: read the installed version's docs; gate advice on a version check.
- **Assuming Elasticsearch compatibility for OpenSearch (or vice versa).** Query or plugin fails. Recovery: test the exact DSL/plugin on the target.
- **Underestimating memory.** Typesense or Meilisearch cannot hold the working set; Elasticsearch heap pressure causes circuit breakers. Recovery: size from measured data, not vendor minimums.
- **Migration without relevance comparison.** The new engine is faster but returns worse results. Recovery: replay the labeled query set on both engines before cutover.
- **No rollback.** Cutover is one-way. Recovery: keep the old engine/index and an alias or traffic switch until the rollback window closes.

## Verification and completion criteria

Complete when:

- the workload contract is written and the shortlist satisfies the hard constraints;
- the comparison rows used are verified against the installed versions;
- a prototype on representative data measured latency and relevance, or the absence of one is stated;
- sizing, backup/restore, upgrade and tenancy plans are documented;
- license and managed-service terms were checked, not assumed;
- the decision, runner-up and reopening trigger are recorded;
- no benchmark or default is claimed unless it was observed or sourced.

Methods: `GET /` or version endpoint on each engine; a load test with the production query mix; a relevance comparison on a labeled set; a restore drill; a failover test. If no environment exists, mark `blocked` and name what is needed.

## Related first-party skills

- `search` (family) and `search-design`, `search-relevance`, `search-synchronization`.
- `database` for engine-neutral persistence decisions; `postgresql` and `postgresql-queries` when PostgreSQL FTS is a candidate.
- `kubernetes`, `devops`, `observability` for running a search cluster.
- `cloud`, `aws`, `gcp`, `azure` for managed service availability and cost.
- `security`, `authentication-authorization` for exposure and tenancy.
- `testing-load` for benchmark methodology.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies; use official engine documentation and first-party guidance.

## Sources

- Elasticsearch reference, current 9.6 line, accessed 2026-12-08: https://www.elastic.co/docs/reference/elasticsearch
- Elasticsearch release notes, 9.6.0, accessed 2026-12-08: https://www.elastic.co/docs/release-notes/elasticsearch
- OpenSearch documentation and release schedule, 3.10 current / 2.19 maintenance, accessed 2026-12-08: https://docs.opensearch.org/latest/ and https://opensearch.org/releases.html
- Meilisearch documentation and releases, 1.60.0 (2026-12-07), accessed 2026-12-08: https://www.meilisearch.com/docs and https://github.com/meilisearch/meilisearch/releases
- Typesense documentation and releases, 30.2, accessed 2026-12-08: https://typesense.org/docs/ and https://github.com/typesense/typesense/releases
- PostgreSQL 19 full text search, accessed 2026-12-08: https://www.postgresql.org/docs/19/textsearch.html

Versions and caveats: [references/sources.md](references/sources.md).

## Reference map

- [Engine comparison](references/engines.md): detailed capabilities, defaults and version differences.
- [Operations](references/operations.md): sizing, cluster topology, backups, upgrades and managed-service limits.
- [Failure modes](references/failure-modes.md): selection and operational mistakes with recovery.
- [Sources](references/sources.md): version record.
