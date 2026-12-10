---
name: search
description: "Use when a task spans application search concerns or the right search capability is not yet obvious: framing the information need, deciding what belongs in the index versus the query versus ranking, choosing between database full-text search and a dedicated engine, or routing to design, engines, relevance, synchronization or the Redis Query Engine. Discovers the installed engine and versions, corpus and update rate, query mix, permission model and evaluation data before recommending anything."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: search
  category: data-persistence
  kind: domain
---

# Search

## Purpose and activation

Turn a vague search request into a bounded problem: what users need to find, which documents represent it, how a query becomes a ranked result list, and which evidence proves the result is good. Application search is three interacting systems, not one endpoint:

- **Index** — what is stored, how text is analyzed, which fields are filterable, sortable or facetable, and how the index is rebuilt.
- **Query** — how user input is parsed, normalized, expanded (synonyms, typo correction), filtered by permissions and constrained by pagination.
- **Ranking** — which signals order the survivors: lexical match, proximity, field importance, popularity, recency, availability, business rules and optional reranking.

Most search bugs are a mismatch between these layers: a ranking tweak cannot fix a tokenization gap, and a mapping change cannot fix a stale index.

Activate when:

- the request is broad ("add search to our store", "search feels bad", "why does this return nothing") and no single child owns it;
- several concerns interact: index schema, engine choice, relevance and synchronization;
- a new search feature needs a baseline before code is written;
- the engine, version or correct capability is unknown and must be discovered first.

Deactivate once the task resolves to one concern: index schema and analyzers are `search-design`; engine choice or cluster operation is `search-engines`; ranking, synonyms, typo tolerance and metrics are `search-relevance`; keeping the index current with the source of truth is `search-synchronization`; using the Redis Query Engine as the backend is `redis-search`.

## When not to use

- **The primary database is the question** (schema, transactions, replication, backups): use `database` or the matching database skill. Search is a derived read model, not the system of record.
- **Queue semantics for an indexing pipeline** (retries, dead letters, ordering): use `message-queues-consumers`; this family decides what must be delivered, not how the broker works.
- **HTTP API shape, authentication or service boundaries around search**: use `backend` / `api-design` and `authentication-authorization`.
- **Pure UI concerns** (autocomplete widget, result page layout): use `frontend` plus `frontend-accessibility`; this family defines the contract the UI consumes.
- **A single tuning lever with a known engine and index**: go directly to `search-relevance` instead of loading the family.
- **A live outage**: stabilize with `reliability-incident-response` first, then resume.
- **A general Redis cache or data-model question without a search index**: use `redis` / `redis-data-model`; `redis-search` owns only the Query Engine.

## Project discovery

Record evidence, not memory. Do not assume an engine, version or default.

| Area | Evidence to collect |
|---|---|
| Engine and version | Service version endpoint, manifest/lockfile, managed-service console. Current anchors on 2026-12-08: Elasticsearch 9.6, OpenSearch 3.10 (2.19 maintenance), Meilisearch 1.60, Typesense 30.2, PostgreSQL 19 full-text search. |
| Client library | SDK name and major version; it can lag the server API. |
| Corpus | Entity or unit indexed, document count, average and max size, languages, attachments, growth rate. |
| Index state | Index names and aliases, mappings/settings, analyzers, searchable/filterable/sortable fields, shard and replica counts. |
| Write path | How changes reach the index: hooks, outbox, CDC, batch job. Observed lag and failure handling. |
| Query path | Query templates, filters, boosts, typo and synonym settings, pagination limits, timeout and fallback. |
| Permissions | Tenant, role or document-level rules; where the filter is applied; whether facets can leak counts. |
| Traffic and quality | Top queries, zero-result rate, click data, latency percentiles, existing judgment sets or dashboards. |
| Constraints | Latency budget, freshness target, data residency, privacy and retention rules, cost ceiling, team operational capacity. |
| Acceptance | The observable result: "an edited product is searchable within 60 s", "misspelled brand queries return the brand in the top 3", "no cross-tenant hit or facet count". |

## Workflow

1. **Frame the information need.** Write representative queries and the result a user would accept for each. Classify them: navigational (one known item), lookup (exact field or ID), exploratory (broad topic), comparison, support, or autocomplete. Different classes need different ranking and UI; one global boost rarely serves all.
2. **Inventory the corpus and truth.** Identify the system of record, the unit indexed (row, aggregate, chunk), stable IDs, soft-delete semantics and which fields carry meaning for matching versus filtering versus display.
3. **Draw the three layers explicitly.** For each requirement, name whether it changes the index, the query or the ranking. A requirement that touches two layers is a sequencing decision, not a single ticket.
4. **Decide build versus reuse versus buy.** Use the table below. Prefer the smallest system that meets relevance, scale, freshness and operational constraints; do not add a second datastore without owning its synchronization and failure modes.
5. **Select the minimum children.** Use the family-selection table. Name each rejected child and why.
6. **Establish a baseline.** Capture index size and settings, a sample of queries with current results, latency percentiles, zero-result rate and a permission test before changing anything.
7. **Sequence by risk.** Permissions and data leakage first, then correctness of the index and sync, then relevance, then performance tuning. A ranking change on a leaking index is worthless.
8. **Verify with scenarios, not vibes.** Use a labeled query set for relevance, injected failures for synchronization, and a negative permission test. State what was not exercised.
9. **Report.** Engine and versions, selected and rejected children, the measured baseline and delta, rollback path, and open items requiring a human decision.

### Build versus reuse versus buy

| Option | Choose when | Watch |
|---|---|---|
| Reuse primary-database full-text search (for example PostgreSQL `tsvector` + GIN) | Small-to-medium corpus, simple relevance, one store, transactional consistency matters, team already operates the database. | Ranking is basic, analyzers are limited, filters compete with OLTP load, and typo/synonym/facet behavior needs custom SQL. |
| Self-hosted dedicated engine (Elasticsearch, OpenSearch, Meilisearch, Typesense) | Relevance, facets, typo tolerance, multi-language analysis, autocomplete or horizontal scale exceed the database. | You now own a second datastore: synchronization, reindex, capacity, upgrades, backups and security. |
| Managed search service | The same needs without a search-operations team, and data residency/cost constraints allow it. | Vendor limits, query DSL differences, network latency and egress; verify the exact engine and version offered. |
| Vector or hybrid retrieval | Semantic similarity is required in addition to lexical matching. | Embedding model versioning, refresh latency, cost, and evaluation that separates lexical from semantic gains. |

Do not run the source database and the index as two unowned sources of truth. Whichever option is chosen, the index is derived and must have a defined convergence path.

### Family selection

| Child | Select when | Do not select when |
|---|---|---|
| `search-design` | Document model, mappings, analyzers, faceting, autocomplete, permission filters or index lifecycle. | The index is fixed and only ranking or sync changes. |
| `search-engines` | Engine choice, version differences, cluster sizing or operational comparison. | The engine is already chosen and healthy. |
| `search-relevance` | Ranking signals, boosts, synonyms, typo tolerance, judgment sets or metrics. | Results are wrong because data is missing or stale. |
| `search-synchronization` | Indexing pipeline, outbox/CDC, idempotency, reindex/alias swap, deletes or drift. | The index is current and the complaint is ordering. |
| `redis-search` | Redis Query Engine is the backend: `FT.CREATE` schema, `FT.SEARCH`/`FT.AGGREGATE`, vector or hybrid queries, index diagnostics. | The engine is Elasticsearch, OpenSearch, Meilisearch, Typesense or database full-text search, or the task is Redis caching or key design. |

Record non-selection explicitly: "no `search-engines` because the cluster is managed and healthy", "no `search-relevance` until synchronization is proven". A non-selection reason is a decision.

## Correctness, security and operations

- **Permissions are part of the query, not the UI.** Apply tenant and ACL filters inside the search request before pagination and facets. Post-filtering a page leaks result counts and can return empty pages. Test with a user who must see nothing.
- **The index is a cache of truth.** Every field that drives filtering or ranking must be derived deterministically from the source, and deletions must propagate. Orphaned documents are a correctness and privacy bug, not a cosmetic one.
- **Analysis is a contract.** Changing an analyzer, synonym list or field type usually requires a reindex. Version the index and switch through an alias rather than mutating a live mapping in place.
- **Pagination is bounded.** Deep offset pagination is expensive and unstable under concurrent writes. Know the engine's result-window limit, use cursor/`search_after` style pagination where supported, and define behavior when the window is exceeded.
- **Fail open or closed deliberately.** When the engine is unavailable, decide whether to fall back to the database, return an error, or serve a cached page. Never silently return unfiltered results in a permission-sensitive path.
- **Do not log raw queries containing personal data.** Aggregate, hash or redact; define retention.
- **Version-dependent advice:** analyzer behavior, typo defaults, vector search, alias APIs and pagination limits differ by engine major. Verify against the installed version and label any assumption.

## Failure modes and recovery

- **Choosing an engine before framing the need.** Leads to a migration that fixes nothing. Recovery: return to the query set and acceptance criteria, then re-evaluate.
- **Treating search as a database query.** Exact SQL semantics (`LIKE`, equality) do not generalize to analyzed, ranked text; and a search index is not transactional. Recovery: separate truth from retrieval.
- **Skipping the permission model.** Cross-tenant leakage is the highest-severity search bug. Recovery: stop, add the filter at the query layer, verify facet counts, re-test before continuing.
- **Loading all five children.** Conflicting advice and wasted context. Recovery: use the selection table and justify each choice.
- **Tuning relevance on a stale or incomplete index.** The measured "improvement" is noise. Recovery: prove convergence first.
- **Assuming defaults.** Typo tolerance, fuzziness, result windows and refresh intervals differ by engine and version. Recovery: read the installed version's documentation and record the value.
- **Reporting unverified results.** Never invent latency, recall or benchmark numbers. Mark the work `blocked` and name the missing data, environment or access.

## Verification and completion criteria

The family task is complete when:

- the engine, version, client, corpus, write path, query path and permission model are recorded from evidence;
- the information need is expressed as representative queries with acceptable results;
- selected and rejected children are justified and the smallest set was used;
- every proposed change states whether it affects index, query or ranking, and how it will be measured;
- a negative permission test and a synchronization convergence test exist where applicable;
- a rollback or containment path exists for every irreversible step (mapping change, alias swap, delete);
- no check is reported as passed unless it was actually run.

Methods: engine version endpoint; `_analyze`-style token inspection; a labeled query set replayed before and after; injected duplicate/late/failed writes; a cross-tenant request expecting zero hits; latency percentiles from a load test on non-production data. If no engine or data is available, set `status: blocked` and name what is needed.

## Related first-party skills

Load on demand; none is mandatory.

- `search-design`, `search-engines`, `search-relevance`, `search-synchronization`, `redis-search` — the five capabilities of this family.
- `database`, `database-modeling`, `database-transactions` — source-of-truth schema and consistency.
- `postgresql` and `postgresql-queries` — when database full-text search or a query plan is the mechanism.
- `backend`, `api-design` — the service contract around search.
- `message-queues-consumers`, `backend-background-work` — indexing pipeline delivery semantics.
- `authentication-authorization` and `security-privacy` — permission filters, tenancy and query-log privacy.
- `testing` and `observability` — query-set tests, convergence checks, zero-result and latency monitoring.
- `reliability-incident-response`, `reliability-rollback` — when a reindex or alias swap becomes a production change.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies to the search family; use official engine documentation and first-party guidance.

## Sources

- Elasticsearch reference documentation, current 9.6 line, accessed 2026-12-08: https://www.elastic.co/docs/reference/elasticsearch
- OpenSearch documentation, current 3.10 line with 2.19 in maintenance, accessed 2026-12-08: https://docs.opensearch.org/latest/
- Meilisearch documentation, engine 1.60.0, accessed 2026-12-08: https://www.meilisearch.com/docs
- Typesense documentation, server 30.2, accessed 2026-12-08: https://typesense.org/docs/
- PostgreSQL 19 documentation, full text search, accessed 2026-12-08: https://www.postgresql.org/docs/19/textsearch.html

Exact versions and caveats are recorded in [references/sources.md](references/sources.md).

## Reference map

- [Framing and routing](references/framing.md): load when turning a vague request into queries, layers and a child selection.
- [Architecture patterns](references/architecture.md): load when comparing database full-text search, dedicated engines, managed services and hybrid retrieval.
- [Failure modes](references/failure-modes.md): load when diagnosing wrong, empty, stale or leaking results.
- [Sources](references/sources.md): load when recording versions and evidence.
