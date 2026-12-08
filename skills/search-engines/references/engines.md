# Engine profiles and comparison details

Load when narrowing the shortlist or reconciling behavior across engines.

## Elasticsearch

- Distributed, Lucene-based, JVM. Rich query DSL, aggregations, analyzers, ingest pipelines, security features and vector search in current releases.
- Strengths: deep relevance controls, aggregations/analytics, document-level security, horizontal scale, broad ecosystem.
- Costs: cluster operations (heap, shards, merges, upgrades), resource footprint, and a relatively steep operational learning curve.
- Version anchor 2026-12-08: 9.6 line (release notes show 9.6.0). Do not carry advice from 7.x/8.x forward without checking the current docs.
- Read the license/distribution terms for the exact version; they have changed historically.

## OpenSearch

- Fork lineage from Elasticsearch 7.x, Apache-governed. Query DSL is similar but not identical; plugins, security defaults and vector features differ.
- Strengths: open governance, security plugin with document/field-level security built into the distribution, managed offerings.
- Costs: same distributed-system operations, plus 2.x → 3.x differences and plugin compatibility.
- Version anchor 2026-12-08: 3.10.1 current, 2.19.8 in maintenance. Treat the two majors as different targets.

## Meilisearch

- Single-binary, Rust, memory-mapped storage. REST API, opinionated defaults: typo tolerance, ranking rules, prefix search, facets over filterable attributes, embedders for hybrid/semantic search.
- Indexing is asynchronous: writes and setting changes become tasks processed by a queue. Many setting changes (searchable attributes, filterable attributes, ranking rules, synonyms, typo settings) can trigger reindexing.
- Strengths: fast to adopt, excellent instant-search defaults, low operational burden, good developer experience.
- Costs: less control over analysis than Lucene-based engines, fewer deep relevance primitives, scaling model depends on edition (cloud/enterprise for sharding).
- Version anchor 2026-12-08: 1.60.0 (released 2026-12-07). Iterates quickly; check setting names per version.

## Typesense

- Single-binary, C++, in-memory index with RocksDB storage. Schema-based collections, typo tolerance, facets, curation, joins, vector/hybrid search, conversational features.
- Strengths: low latency, simple operations, predictable HA via a Raft-style cluster, good typo-tolerant search.
- Costs: the working set must fit RAM; schema changes can block writes; API evolves quickly (30.x moved synonyms and overrides to top-level sets).
- Version anchor 2026-12-08: 30.2. Whole-number versioning began at 26.0.

## PostgreSQL full-text search

- `tsvector`/`tsquery`, GIN/GiST indexes, text search configurations, dictionaries, `ts_rank`/`ts_rank_cd`, `ts_headline`.
- Strengths: no new service, transactional consistency, SQL filters and RLS, one backup/HA story, familiar operations.
- Costs: no built-in typo tolerance, limited facets (ordinary SQL), ranking is basic, and heavy search competes with OLTP.
- Version anchor 2026-12-08: PostgreSQL 19.0 (2026-11-19); 15–19 supported.

## Choosing between them

| If the dominant constraint is… | Lean toward… |
|---|---|
| Strong consistency, one datastore, simple relevance, small team | PostgreSQL FTS |
| Instant search with typo tolerance, small ops team, moderate corpus | Meilisearch or Typesense |
| Deep relevance, aggregations, multi-tenancy, large scale, existing skill | Elasticsearch or OpenSearch |
| Open governance or built-in security plugin | OpenSearch |
| Lowest latency on a memory-resident corpus | Typesense |
| Hybrid/semantic search | Current releases of Meilisearch, Typesense, Elasticsearch/OpenSearch (verify version support) |

These are tendencies, not rules. A requirement like "document-level security at 50M documents" or "offline air-gapped deployment" can override the tendency.

## Cross-engine vocabulary

| Concept | Elasticsearch/OpenSearch | Meilisearch | Typesense | PostgreSQL |
|---|---|---|---|---|
| Index | index | index | collection | table + `tsvector` column |
| Schema | mapping | settings | collection schema | column definitions |
| Document | document | document | document | row |
| Field weight | boost / multi-match | searchableAttributes order | `query_by` order / weights | `setweight` A–D |
| Filter | filter clause | filter expression | `filter_by` | `WHERE` |
| Facet | aggregation | facet on filterable attr | `facet_by` | `GROUP BY` |
| Typo | fuzziness | typo tolerance | `num_typos` | none built in |

Use this to translate a requirement, then confirm the exact parameter on the target version.
