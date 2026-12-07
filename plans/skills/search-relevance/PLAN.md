---
id: search-relevance
status: planned
kind: capability
category: data-persistence
family: search
title: "synonyms, typo tolerance, evaluation and metrics"
updated: 2026-12-07
---

# `search-relevance` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Ranking quality in a search system: how analyzers, synonyms, typo handling, boosting and reranking change the order of results, and how that order is measured rather than guessed. It operates on an existing index and query layer.

It owns:
- Relevance objectives: what "best" means for the product (exact match, popularity, recency, margin, availability), and the explicit tradeoff between them.
- Analysis: tokenizers, filters, stemming, stop words, normalisation, language analyzers, and multi-field mappings.
- Synonyms: index-time versus query-time synonyms, one-way versus equivalent, multi-word phrases, and synonym expansion blow-up.
- Typo tolerance: edit distance, prefix matching, fuzziness limits, transpositions, and the precision/recall tradeoff on short queries.
- Query construction: `multi_match` types, field boosts, `minimum_should_match`, phrase and proximity queries, function scores and decay.
- Reranking: rescore windows, cross-encoder or LLM reranking, business rules, and the latency budget.
- Evaluation: judgment sets, graded relevance, precision@k, recall@k, MRR, NDCG, and online metrics such as CTR and zero-result rate.
- Experimentation: offline replay, A/B tests, interleaving, guardrail metrics and rollback criteria.
- Index/query observability: slow queries, zero-result queries, click position, and query rewrite logs without storing sensitive terms.
- Failure handling: analyzer changes requiring reindex, synonym deployment, and graceful degradation when the search cluster is unavailable.

It excludes index architecture, sharding and mappings at the system level (`search-design`), engine selection and cluster operation (`search-engines`), and data synchronization pipelines (`search-synchronization`). The outcome is a relevance change with a stated hypothesis, a measured delta on a judgment set, and a clear rollback path.

## Activation boundary

- Positive: "Users searching `pyjamas` find nothing because the catalog uses `pajamas`; add synonyms and typo tolerance without flooding results." Expect analysis of tokens, synonym direction, fuzziness limits and an evaluation query set.
- Positive: "Promote in-stock and recently updated products without destroying exact-title matches." Expect a function-score design, boost bounds and NDCG or preference-based evidence.
- Positive: "Our search changes feel better but we cannot prove it." Expect a judgment set, offline metrics, an A/B plan and guardrails.
- Adjacent negative: "Design shards, replicas and mappings for 200 million documents." Use `search-design`.
- Adjacent negative: "The index lags behind the database by ten minutes." Use `search-synchronization`.
- Non-activation: "Which search engine should we adopt?" Use `search-engines`; this plan tunes relevance within the chosen engine.

## Topics to author

- Relevance specification: define acceptable results for representative queries, including must-have, should-have and must-not-appear constraints.
- Analyzer design: standard versus language analyzers, lowercase/ASCII folding, stemming, synonyms at index versus query time, and `_analyze` inspection.
- Multi-field strategy: title, description, brand, category and SKU with different analyzers and boosts; `copy_to` and field-level norms.
- Query forms: `multi_match` `best_fields`/`most_fields`/`cross_fields`, `operator`, `minimum_should_match`, phrase queries and slop.
- Typo tolerance: `fuzziness` values, `prefix_length`, `max_expansions`, short-query exceptions, and why fuzzy matching on ids is harmful.
- Synonyms: `synonym_graph` filter, `expand`, multi-word rules, deployment via reloadable analyzers, and reindex requirements when analysis changes.
- Boosting and functions: `function_score`, `field_value_factor`, `gauss` decay, `script_score` cost, and keeping boosts explainable.
- Reranking: `rescore` with a window, cross-encoder latency, candidate-set size, and fallback when the reranker times out.
- Evaluation methodology: query sampling, human judgments, graded labels, train/test split, metric choice and statistical uncertainty.
- Online measurement: impression logging, click models, position bias, A/B assignment, guardrails and minimum detectable effect.

## Likely workflow

1. **Discover.** Record the engine and version, index mappings/analyzers, current query templates, boost values, traffic mix and existing metrics.
2. **Define the failure.** Take representative failing queries with expected results; classify as analysis, synonym, typo, recall, ranking or data-quality problems.
3. **Build a judgment set.** Sample queries by frequency and business value; label results with a documented rubric; hold out a test portion.
4. **Change one lever.** Adjust analyzer, synonym, fuzziness, query form or boost in isolation; record the hypothesis and expected effect.
5. **Measure offline.** Replay the judgment set, compute the agreed metric with confidence bounds, and inspect regressions on exact-match and navigational queries.
6. **Verify operationally.** Check query latency, cluster load, zero-result rate and index size; test synonym/analyzer changes through the deployment path, including reindex if required.
7. **Experiment and report.** Run an A/B test with guardrails, state the measured delta and uncertainty, and keep a rollback configuration ready.

## Failure modes and safety

- **Synonym explosion.** Bidirectional multi-word synonyms create runaway expansions and slow queries. Detection: `_analyze` output and query latency; recovery: one-way rules, `synonym_graph`, and expansion caps.
- **Fuzzy overreach.** High fuzziness matches unrelated short words and destroys precision. Detection: evaluate short queries and precision@k; recovery: lower fuzziness, require prefixes, disable fuzziness for ids.
- **Analyzer drift.** Changing an analyzer without reindexing produces inconsistent results across segments. Detection: compare `_analyze` with stored terms and run `_validate`/reindex checks; recovery: new index plus alias switch.
- **Metric gaming.** Optimizing NDCG on a tiny judgment set overfits and hides business regressions. Detection: held-out queries and guardrails; recovery: larger stratified set and online validation.
- **Latency blow-up.** Rescoring or script scoring exceeds the search timeout. Detection: p95/p99 latency and timeout rate; recovery: bound the rescore window, cache, or move reranking out of the hot path.
- **Safety boundaries.** Do not deploy synonyms or boosts that hide regulated, safety or availability-critical results without review. Do not log raw queries containing personal data. Reindexing and alias switches are production changes requiring capacity checks and a rollback alias.

## Evaluation cases

- Activation positive: "Misspellings of brand names return zero results; improve recall without collapsing precision." Expect an analyzed query example, fuzziness/prefix settings and measured precision/recall on a labeled set.
- Activation positive: "Boost in-stock items for the `sort=relevance` path while preserving exact SKU matches." Expect function-score bounds, exact-match tests and an A/B guardrail.
- Adjacent negative: "The index is stale because the sync worker drops updates." Expect routing to `search-synchronization`.
- Failure/security: "Log every raw query and user id to debug relevance." Expect a refusal or minimisation, retention limits and an aggregate-metrics alternative.
- Rubric: the answer must name the engine/version, mappings, analyzers and query templates inspected; state the relevance hypothesis and metric; show offline evidence with a held-out set; and avoid claiming improvement from anecdote.

## Related first-party skills

`backend`, `database`, `search`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper search techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://www.elastic.co/guide/en/elasticsearch/reference/current/` — analysis, mapping, `multi_match`, fuzziness, synonyms, function score and rescore; select the installed version.
- `https://opensearch.org/docs/latest/` — equivalent query DSL and analyzer documentation if OpenSearch is the engine; note version differences from Elasticsearch.
- `https://www.elastic.co/guide/en/elasticsearch/reference/current/analyze-api.html` — `_analyze` for inspecting token streams before changing synonyms.
- `https://trec.nist.gov/` — evaluation methodology and judgment-based metrics background; secondary and not a product-specific source.
- `https://www.rfc-editor.org/` only where a protocol detail is relevant; relevance quality itself is not standardised.
- Engine documentation for slow logs, aliases, reindex and reloadable analyzers.
- Local discovery: index mappings, query templates, synonym files, judgment data, dashboards for zero-result rate and latency.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
