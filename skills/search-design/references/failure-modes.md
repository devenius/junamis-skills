# Search design failure modes and recovery

Load when a mapping, analyzer, facet, autocomplete or pagination behavior is wrong.

## Mapping and schema

| Symptom | Cause | Check | Fix |
|---|---|---|---|
| Aggregation error on a field | Field is analyzed `text`, not `keyword` | Inspect mapping type | Add `keyword` sub-field; reindex; aggregate on it |
| Numeric filter returns odd results | Value indexed as text or wrong numeric type | Inspect mapping and sample `_source` | Fix the type in a new index; reindex |
| New field silently unsearchable | Dynamic mapping guessed `text` or ignored the field | Inspect generated mapping | Use explicit mapping; reindex |
| Mapping conflict on a field | Same field name used with different types across documents | Bulk errors / mapping exception | Separate fields or normalize the source; new index |
| Index size grows unexpectedly | Dynamic fields, huge text stored, unnecessary doc values | Index stats per field | Prune fields, `index: false`, adjust norms/doc values; reindex |

Mapping errors surface late. Validate with a representative bulk load before indexing everything.

## Analysis

- **Document present, query misses.** Compare the analyzed tokens of the document and the query. Common causes: stemming on one side only; language mismatch; stop words removing a meaningful term; punctuation splitting an identifier; case/accent folding on one side only.
- **Over-matching.** A `standard` analyzer on a code or SKU field breaks it into pieces. Use a `keyword` field for exact identifiers.
- **Autocomplete does not match mid-word.** Prefix/edge n-grams were not configured. Decide whether mid-word matching is actually desired before adding infix indexes.
- **Changing an analyzer on a live index.** Old segments keep old terms and results become inconsistent. Recovery: new index with the new analyzer, reindex, alias swap, rollback alias. Never assume an in-place analyzer change applies to existing data.

## Filters and facets

- **Facet values are token fragments.** The field is `text`. Move to a `keyword` representation.
- **Facet count exceeds what the user can see.** The facet is computed before the permission filter. Move the filter into the query and recompute.
- **Filter matches too broadly.** `:` semantics may be word-level partial; use exact `:=`-style matching for full values where the engine supports it.
- **Array filter semantics misunderstood.** `genres: Rock AND genres: Pop` on an array matches documents containing both values, which may be intended or not. State the intended semantics.
- **Missing values.** Nulls and empty arrays are not indexed like values; decide whether "unknown" must be filterable explicitly.

## Pagination

- **Empty page beyond the window.** The engine caps results (Elasticsearch/OpenSearch `max_result_window` default 10000; Meilisearch `maxTotalHits` default 1000; Typesense per-page cap). Detect and communicate instead of returning silence.
- **Duplicates or skipped documents across pages.** No stable tie-breaker in the sort. Add a unique field to the sort and use `search_after`/keyset.
- **Latency grows with page number.** Deep offset. Switch to cursor pagination or narrow the filter.

## Permissions

- **Cross-tenant hit.** The filter is missing on a code path or the cache key omits the tenant. Add the filter centrally and a negative test.
- **ACL stale after a share change.** Permission updates are not synchronized as document updates. Route ACL changes through the same pipeline as content.
- **Scoped key too broad.** A search-only key allows more indices or a wider filter than intended. Review key scopes and rotate.

## Lifecycle

- **Alias points at the wrong index after a failed swap.** Verify alias targets as a deploy check; keep the previous index for rollback.
- **Reindex loses concurrent writes.** Backfill without catch-up. Combine a snapshot/backfill with an outbox catch-up phase before swapping.
- **Disk exhausted during reindex.** Two indices plus merging need headroom. Measure and plan capacity; do not run at 90% disk.
- **Deleted index unrecoverable.** No snapshot. Take one before any destructive step.

## Reporting

When you cannot inspect the mapping, analyzer output, or permission behavior, say so. A design recommendation without evidence is an assumption; label it and give the exact check that would confirm it.
