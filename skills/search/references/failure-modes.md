# Search failure modes and recovery

Load when diagnosing results that are wrong, empty, stale, slow or leaking.

## Empty or missing results

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| A document that exists in the DB is absent from search | Indexing pipeline dropped it, mapping rejected the field, or a filter excludes it | Compare counts for a known ID; inspect bulk response errors; request the document by ID | Fix the pipeline, backfill the ID, re-check mapping |
| Query returns nothing but terms are present | Analyzer mismatch between index and query (stemming, language, stop words), or all terms required | Inspect tokens with the engine's analyze endpoint; try a single term | Use the same analyzer for index and query; relax `minimum_should_match` |
| Works in dev, empty in prod | Different index, alias or analyzer version; permission filter too broad | Compare index settings and alias targets; test as the production user | Align configuration; add a permission test |
| Only short queries work | Prefix/autocomplete not configured, or min word length for typos | Test 1–3 character queries | Add prefix search or edge n-grams deliberately |

## Wrong ordering

- **Boost without bounds**: a large field or function boost overwhelms exact matches. Cap boosts and test exact-title and SKU queries as guardrails.
- **Typo overreach**: high fuzziness matches unrelated short words. Lower fuzziness, require a prefix, disable typos on identifiers.
- **Synonym explosion**: bidirectional multi-word synonyms expand into many clauses and change ranking as much as recall. Inspect analysis output; prefer one-way or graph-based rules with expansion limits.
- **Tie-breaking is undefined**: equal scores return arbitrary order and pagination becomes unstable. Add a deterministic tie-breaker (for example a stable ID) and document it.

## Stale or resurrected data

- **Lost update after commit**: the DB transaction commits but the index write fails and is never retried. Detect with count/checksum comparison. Fix with an outbox or CDC plus a retrying relay.
- **Out-of-order apply**: an old update arrives after a delete and resurrects the document. Detect with versioned events. Fix with per-document sequence/version rejection or last-write-wins by a monotonic version.
- **Deleted documents remain**: deletes are not emitted, or a soft delete is not translated. Detect by counting tombstones versus index docs. Fix the delete path and run a reconciliation.
- **Alias points at the wrong index**: after a failed cutover, queries hit a stale index. Verify alias targets as part of the deploy check.

## Slow queries

- Deep pagination, unbounded wildcards, huge `terms` clauses, script scoring, or rescoring a large window.
- High-cardinality facets computed over the full result set.
- Cold caches after a deploy or a large merge.
- A single expensive analyzer or synonym set.

Measure p95/p99 with the production query mix, inspect slow logs, and bound the expensive features (window size, result window, facet count) before adding hardware.

## Permission and privacy failures

- Filtering after pagination: an empty page or a count that reveals hidden documents.
- Facet counts computed before the ACL filter: leaks the existence of other tenants' values.
- Cached results shared across users without the tenant key in the cache key.
- Raw queries containing personal data written to logs.
- Orphaned documents from deleted tenants still searchable.

Treat any of these as a security issue: stop the feature, fix the filter placement, add a negative test (user must see zero hits and zero facet counts), and define log redaction and retention.

## Recovery discipline

1. Stop changing the system; capture the current state (index, alias, settings, versions, sample queries).
2. Reproduce with a minimal query and a known document.
3. Decide whether the defect is index, query, ranking or sync before touching anything.
4. Prefer a reversible fix: new index plus alias swap, not in-place mapping mutation.
5. Verify with the labeled query set, the permission test and the convergence test.
6. Report what was fixed, what was measured, and what remains unverified.
