---
name: search-design
description: "Use when shaping how search data is stored and retrieved: document and field modeling, mappings, analyzers, multi-field strategy, faceting, autocomplete, permissions-aware filtering, pagination limits and index lifecycle (templates, aliases, rollover, reindex). Produces an index design with explicit field roles and a safe change path, verified against the installed engine version."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: search
  category: data-persistence
  kind: capability
---

# Search design

## Purpose and activation

Design the index and query surface so the right documents are retrievable, filterable and facettable, and so the design can evolve without downtime. This capability owns the shape of the data in the search engine: documents, fields, analysis, filterable attributes, facet behavior, autocomplete, permission clauses, pagination and index lifecycle.

Activate when:

- defining or reviewing an index mapping, collection schema or `tsvector` column;
- text does not match as expected (accents, plurals, languages, punctuation, IDs);
- adding filters, facets, sorting or autocomplete;
- results must respect tenants, roles or document-level permissions;
- an index needs a new field, analyzer or mapping without breaking production;
- deep pagination, result windows or index growth need a decision.

## When not to use

- **Ordering is wrong but the right documents are present**: use `search-relevance`.
- **Documents are missing or stale**: use `search-synchronization`; a mapping change cannot fix a dropped event.
- **Engine selection or cluster sizing**: use `search-engines`.
- **Source-of-truth schema and transactions**: use `database` / `database-modeling`; the search document is a derived projection.
- **Broker semantics for the indexing pipeline**: use `message-queues-consumers`.
- **The UI widget itself**: use `frontend` and `frontend-accessibility`; this skill defines the API contract.

## Project discovery

Record evidence before proposing a mapping.

| Area | Evidence to collect |
|---|---|
| Engine and version | Service version; client library major. Current anchors on 2026-12-08: Elasticsearch 9.6, OpenSearch 3.10 (2.19 maintenance), Meilisearch 1.60, Typesense 30.2, PostgreSQL 19. |
| Current schema | Mappings/settings, collection schema, or `tsvector` definition and indexes. Field types, analyzers, `index`/`doc_values` flags. |
| Data shape | One sample document per entity type; field cardinality; nullability; language; max lengths; nested arrays. |
| Query access patterns | Which fields are searched, filtered, sorted, faceted, highlighted or only displayed. Frequency and latency budget per pattern. |
| Permissions | Tenancy model, roles, document-level ACLs, where the filter is applied, whether scoped API keys or tokens exist. |
| Lifecycle | Index/alias names, templates, rollover/retention policy, reindex history, snapshot policy. |
| Pagination | Expected result depth, UI page size, whether infinite scroll or export exists, engine result-window limits. |
| Acceptance | Measurable: "filter + facet query p95 < 150 ms", "tenant A sees zero of tenant B's documents and facets", "a new field can be added with no downtime". |

## Workflow

1. **Model the document around queries, not around the source table.** Start from the access patterns; each field gets exactly one primary role: match, filter, sort, facet, highlight, display, or permission. A field that serves several roles usually needs several representations (for example `name` as analyzed text plus `name.keyword`).
2. **Choose identifiers and tenancy.** Use a stable, immutable document ID derived from the source. Include the tenant or ACL fields needed for filtering in every document. Never rely on the UI to hide documents.
3. **Define analysis per field.** Use language-appropriate analyzers; decide lowercase, accent folding, stemming, stop words, synonyms and n-grams explicitly. Inspect tokens with the engine's analyze endpoint before indexing a large corpus.
4. **Separate index-time and search-time analysis.** Autocomplete often needs edge n-grams or a dedicated completion field at index time and a simpler analyzer at query time. Mismatched analyzers are a top cause of "the document is there but does not match".
5. **Design filters and facets.** Only `keyword`-like fields (or fields with doc values) belong in filters and facets. Bound facet cardinality and value count. Confirm whether facet counts are computed before or after the permission filter.
6. **Design autocomplete.** Choose prefix search, edge n-grams, a completion field or a dedicated suggest index based on latency, ranking and multi-language needs. Cap result size and debounce in the client.
7. **Design pagination.** Know the engine's result-window limit, prefer cursor/`search_after` style pagination for deep lists, and define behavior when the limit is exceeded (error, capped page, or a different export path).
8. **Make permissions a first-class clause.** Apply tenant/ACL filters inside the query before ranking, pagination and facets. Choose the enforcement point: application-built filter, scoped API key, document-level security, or row-level security in the database-backed case.
9. **Plan the lifecycle.** Use index templates and aliases; write to an alias; roll over by size/age; reindex into a new index and swap. Define retention and snapshots.
10. **Verify and report.** Test with representative documents, a cross-tenant negative case, a facet count check, a deep-pagination case and an analyzer inspection. Report versions, settings, evidence and what was not checked.

## Field roles

| Role | Typical mapping | Notes |
|---|---|---|
| Full-text match | `text` with a language analyzer | Multi-field for exact and sort variants |
| Exact filter | `keyword` (or numeric/boolean/date) | Needed for facets and aggregations |
| Sort | `keyword`, date, numeric with doc values | Sorting on analyzed `text` is invalid |
| Facet | `keyword` or numeric with doc values | High cardinality needs a bound |
| Permission | `keyword` (tenant, role, ACL terms) | Must be filterable; test negative |
| Display only | `index: false` / non-searchable attribute | Saves index size and avoids accidental matching |
| Autocomplete | Completion field, edge n-gram text, or prefix-enabled field | Separate from the main relevance field |
| Vector | Dense vector field with declared dimensions | Version-gated; see the engine docs |

## Worked document shape

A product document that must be matched, filtered, faceted, sorted and permission-checked:

```
{
  "id": "prod_123",              // stable source id
  "tenant_id": "t_42",            // permission filter, keyword
  "visibility": ["public"],      // permission filter, keyword terms
  "title": "Wool winter coat",    // text, language analyzer
  "title_keyword": "...",        // keyword for sort/exact
  "description": "...",          // text, maybe a cheaper analyzer
  "brand": "Acme",               // keyword + text sub-field
  "category_ids": ["c_7"],       // keyword, facet
  "price_cents": 12900,          // numeric, filter/sort
  "in_stock": true,              // boolean, filter
  "updated_at": "2026-12-08T...", // date, sort/recency
  "suggest": "Wool winter coat"  // completion/prefix field
}
```

Rules this shape encodes: one document per product; permission fields present on every document; facets and filters on `keyword`/numeric, never on analyzed text; a separate field for autocomplete; a timestamp for recency and incremental sync. Nested variants (SKUs, variants, comments) should be modeled deliberately: nested documents preserve per-object correlation but cost more; flattened objects are cheaper but lose it.

## Engine-specific notes

| Concern | Elasticsearch / OpenSearch | Meilisearch | Typesense | PostgreSQL FTS |
|---|---|---|---|---|
| Field settings | Explicit mapping; `text` + `keyword` multi-field | `searchableAttributes`, `filterableAttributes`, `sortableAttributes` | Collection schema: field `type`, `facet`, `sort`, `index`, `optional` | `tsvector` column + GIN/GiST; separate columns for filters |
| Analysis | Analyzer, tokenizer, filters, normalizer; multi-field | Built-in tokenizer plus stop words, separators, synonyms, language settings | Token separators, symbols, stemming, stop words per collection | Text search configuration, dictionaries, parser |
| Facets | Aggregations on `keyword` fields | Facets require `filterableAttributes` | Facets require field marked `facet: true` | `GROUP BY` on ordinary columns, not the `tsvector` |
| Autocomplete | Completion field, edge n-grams, `search_as_you_type` | Prefix search (indexing-time by default) | `prefix=true` on the last token | `to_tsquery` prefix `:*` or trigram index |
| Deep pagination | `from`/`size` window, `search_after`, point-in-time | `limit`/`offset` bounded by `pagination.maxTotalHits` | `page`/`per_page` or `offset`/`limit` | `LIMIT`/`OFFSET` or keyset pagination |
| Permission filter | Query filter, document-level security, API key role | Filter expression on filterable attributes | `filter_by`, scoped API keys | `WHERE` clause / row-level security |

Treat the table as a discovery checklist, not a substitute for the installed version's documentation. Names and defaults change between majors.

## Correctness, security and operations

- **Analyzer consistency.** Index and query analyzers must agree for the terms you expect to match. Use analyze-style inspection on real queries; do not reason from the source string.
- **Mapping is mostly immutable.** Adding a field is usually safe; changing a field's type or analyzer generally requires a new index and reindex. Plan the alias swap from the start.
- **Permissions before pagination.** Post-filtering returns short or empty pages and leaks counts. Apply filters in the query and verify facet counts too.
- **Facet cardinality and cost.** Unbounded facets on high-cardinality fields are slow and memory-hungry. Set a value cap and consider sampled or approximate counts where the engine supports them.
- **Pagination limits.** Deep offsets are expensive and inconsistent under writes. Document the result window and provide a cursor or export path when users need more.
- **Dynamic mappings are a risk.** Disable or constrain them; an unexpected field can inflate the index or change type inference.
- **Retention and privacy.** Index only fields the product needs; define deletion, redaction and retention. Search indexes are copies and often outlive the source by accident.
- **Version-dependent advice.** Analyzer availability, completion fields, vector fields, facet behavior and result-window defaults differ by engine and major. Verify on the installed version and label assumptions.

## Failure modes and recovery

- **Text field used as a filter/facet.** Aggregations fail or return token fragments. Recovery: add a `keyword` sub-field, reindex, and move the filter.
- **Analyzer changed in place.** Old segments keep old terms; results are inconsistent. Recovery: new index with the new analyzer, reindex, alias swap, rollback alias.
- **Permission filter added after paging.** Empty pages and leaked counts. Recovery: move the filter into the query and test facets.
- **Autocomplete implemented as a full search on every keystroke.** Latency and load explode. Recovery: dedicated prefix/completion field, debounce, result cap.
- **Unbounded dynamic mapping.** Index blowup and mapping conflicts. Recovery: explicit mappings, `dynamic: strict` or false, reindex.
- **Deep pagination out of range.** Silent empty results past the window. Recovery: detect the limit, switch to cursor pagination or an export path, and tell the user.
- **Index deleted or alias pointed wrong.** Data loss or stale results. Recovery: restore the alias to the previous index, restore from snapshot if needed; require a snapshot before destructive changes.
- **Reporting unverified settings.** Never claim a default, limit or behavior that was not read from the installed version's docs. Mark `blocked` and name the missing evidence.

## Verification and completion criteria

Complete when:

- every field has a stated role and mapping, and the mapping matches the access patterns;
- analysis is inspected on real query/document samples for each language;
- filter and facet fields are filterable, bounded and permission-safe;
- autocomplete and pagination behavior is defined, including limits;
- the lifecycle (template, alias, rollover, retention, snapshot) is documented;
- there is a cross-tenant negative test and a plan to change the mapping without downtime;
- no check is claimed as passed unless it was run.

Methods: analyze endpoint output before/after; a query per access pattern with expected IDs; facet counts for a restricted user; a deep-page request at and beyond the window; an alias-target check; a reindex rehearsal on a copy.

## Related first-party skills

- `search` and its siblings `search-engines`, `search-relevance`, `search-synchronization` when the task crosses layers.
- `database`, `database-modeling` for the source schema; `postgresql` when PostgreSQL full-text search is the engine.
- `authentication-authorization`, `security-privacy` for tenancy and document-level access.
- `backend`, `api-design` for the query contract exposed to clients.
- `testing` for fixture and negative-test strategy.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies; use official engine documentation and first-party guidance.

## Sources

- Elasticsearch reference: mappings, analysis, index settings, accessed 2026-12-08: https://www.elastic.co/docs/reference/elasticsearch
- OpenSearch documentation, including mappings, index templates, aliases and document-level security, accessed 2026-12-08: https://docs.opensearch.org/latest/
- Meilisearch settings (searchable, filterable, sortable attributes, ranking rules, typo, faceting, pagination), engine 1.60.0, accessed 2026-12-08: https://www.meilisearch.com/docs/reference/api/settings
- Typesense search and collection schema parameters, server 30.2, accessed 2026-12-08: https://typesense.org/docs/30.2/api/search.html
- PostgreSQL 19 full text search: tables, indexes, configurations, accessed 2026-12-08: https://www.postgresql.org/docs/19/textsearch.html

Exact versions are recorded in [references/sources.md](references/sources.md).

## Reference map

- [Index design](references/design.md): field modeling, analyzers, facets, autocomplete and pagination.
- [Permissions and lifecycle](references/permissions-and-lifecycle.md): permission-aware filtering, aliases, templates, rollover and reindex.
- [Failure modes](references/failure-modes.md): diagnosis and recovery for mapping, analysis and pagination defects.
- [Sources](references/sources.md): version record and caveats.
