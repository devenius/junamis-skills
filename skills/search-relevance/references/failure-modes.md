# Relevance failure modes and recovery

Load when results are missing, over-matched, misordered, slow or the metrics are misleading.

## Recall problems (nothing or too little)

| Cause | Check | Recovery |
|---|---|---|
| Analyzer mismatch between index and query | Compare token streams for document and query | Align analyzers; reindex if index-time analysis changed |
| All terms required | `minimum_should_match` / operator | Relax to a percentage or add a fallback query |
| Stop words removed a meaningful term | Analyzed query | Customize stop words or search a keyword sub-field |
| Language mismatch | Analyzer per field and document language | Language-appropriate analyzers; per-language fields |
| Typo too strict for the query length | Fuzziness thresholds | Adjust length thresholds; add a prefix requirement |
| Synonym direction missing | Synonym rules | Add the one-way rule; test precision |
| Documents absent | Count comparison | This is synchronization; route there |

## Precision problems (too much)

- Fuzziness too high on short words: lower it and require a prefix.
- Prefix matching on every term: enable only for the last token and only where intended.
- Weak `minimum_should_match`: tighten for long queries.
- Over-broad synonyms: make them one-way or remove multi-word equivalents.
- Boosts that swamp text relevance: bound business functions and test canonical queries.

## Ordering problems

- **No stable tie-breaker**: equal scores shuffle between pages. Add a unique deterministic field to the sort.
- **Boost creep**: audit all boost values, assign owners, and prune. Keep them in versioned config.
- **Popularity feedback loop**: clicked items get more clicks. Use position-aware click models or cap the popularity contribution.
- **Exact matches not first**: add an exact-match guardrail or a strong keyword sub-field boost.
- **Segment-level inconsistency**: an analyzer changed without reindexing. Verify tokens on old and new documents; reindex through an alias.

## Metric problems

- **Overfitting**: the test set was used to tune. Keep a true holdout and re-label.
- **Aggregate hides a class regression**: segment by query class.
- **Wrong k**: precision@3 when users scroll to 20 measures the wrong thing.
- **Unversioned set**: labels, rubric or engine changed and the comparison is meaningless.
- **No uncertainty**: a 0.02 NDCG delta on 40 queries is noise. Report intervals and query counts.
- **Offline/online disagreement**: trust the online experiment for the ship decision and investigate the set.

## Latency and load

- Rescore window too large, script scoring, wildcard/regex queries, huge synonym expansion, high-cardinality facets, or per-keystroke search.
- Measure p95/p99 with the production mix; set timeouts and a fallback order.
- Move expensive reranking out of the hot path or cache it.

## Privacy and safety

- Raw queries with personal data in logs: redact/hash, set retention, restrict access.
- Boost rules that hide recall, safety or availability notices: review with the product/legal owner.
- Curation that silences organic regressions: audit pinned rules, expire them, and compare with curation disabled.
- Cross-tenant leakage from a shared cache key: include the tenant in the key.

## Reporting

State the engine and version, the mappings/analyzers/query templates inspected, the hypothesis, the metric and k, the judgment-set size and provenance, the delta with uncertainty, the guardrails, and the rollback config. If any of these is missing, label the improvement `unverified` instead of claiming it.
