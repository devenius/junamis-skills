# Relevance engineering

Load when improving recall, precision or ordering with a concrete lever.

## Signals, in the order they usually matter

1. **Lexical match quality** — how many query terms matched, in which fields, how close together, whether as a phrase.
2. **Field importance** — title/SKU/name above brand, category, description, body. Expressed by boosts or searchable-attribute order.
3. **Exactness** — exact phrase, exact title, exact identifier. Often deserves a hard guardrail rather than a soft boost.
4. **Popularity and behavioral signals** — clicks, purchases, views. Powerful but biased by position; use with care and decay.
5. **Freshness** — recency for news, changelogs, listings; less important for reference content.
6. **Business and availability signals** — stock, margin, sponsorship, distance. Must be bounded and explainable.
7. **Personalization** — user history or segment. Highest complexity; needs privacy review and a fallback for cold users.
8. **Semantic similarity / reranking** — when lexical signals miss paraphrase or long documents.

Do not stack several weak signals to compensate for a broken analyzer. Fix the tokens first.

## Synonyms

- **Query-time vs index-time.** Query-time synonyms (`synonym_graph` in Elasticsearch/OpenSearch, synonyms setting in Meilisearch, synonym sets in Typesense) can be changed without reindexing and handle multi-word rules better. Index-time synonyms change the stored terms and require a reindex.
- **One-way vs equivalent.** `pyjamas => pajamas` expands one direction; an equivalent rule expands both. Bidirectional multi-word synonyms are the classic cause of runaway query expansion.
- **Keep expansions bounded.** Prefer graph form for multi-word rules, cap the number of synonym alternatives, and inspect the analyzed query before and after.
- **Test precision, not just recall.** A synonym that matches "phone" to "iPhone" helps one query and pollutes another; measure on a labeled set.

## Typo tolerance

- Fuzziness is a precision/recall tradeoff that gets worse on short words. Use length thresholds (one typo only above a minimum length, two above a larger one), require a prefix, and disable typos on identifiers, emails, phone numbers and SKUs.
- Transpositions (`ab`→`ba`) are usually cheaper than arbitrary edits; Damerau–Levenshtein is the common measure in typo-tolerant engines.
- Typo correction should be a fallback, not the primary matcher: try exact first, then typo-corrected, and report which was used.
- Watch `max_expansions`-style limits: fuzzy matching is expansion, and an unbounded expansion is a latency incident.
- Verify defaults per engine: Typesense `num_typos` is 2 by default with `min_len_1typo` 4 and `min_len_2typo` 7; Meilisearch defaults `oneTypo` to word length 5 and `twoTypos` to 9. These are product defaults, not universal truths.

## Query forms

- **`multi_match` types** (Elasticsearch/OpenSearch): `best_fields`, `most_fields`, `cross_fields`, `phrase`, `phrase_prefix`. Each optimizes a different intent; do not use one everywhere.
- **`minimum_should_match`**: a percentage rule adapts to query length; a fixed count does not. Record the rule and test both very short and very long queries.
- **Phrase / slop**: use for names and quoted input; measure the recall loss.
- **Field weights**: keep a small, documented set. A boost of 100 on one field is usually a bug or a hidden hard rule.

## Boosting and function scores

- Prefer explicit, bounded functions: `field_value_factor` with `modifier` and `factor` clamped by `max`, `gauss`/`exp`/`linear` decay with `origin`, `scale`, `offset`, `decay`, and `weight` per function.
- Keep the text relevance score as the base; add business scores as a bounded bonus. Otherwise a popular but irrelevant document outranks an exact match.
- Avoid `script_score` in the hot path unless measured; it is the most common latency blow-up.
- Write down the intended ordering for a handful of canonical queries and test it after every boost change.

## Reranking

- **Rescore window**: rerank only the top N from the first pass. Larger windows cost more; smaller windows cannot rescue documents the first pass missed.
- **Cross-encoder / LLM rerank**: higher precision, much higher latency and cost. Define candidate size, timeout, fallback to the first-pass order, and a cache policy.
- **Business rules after reranking**: curation and pinned results should be explicit, owned, expiring and audited.

## Analyzer changes

Changing tokenization, stemming, stop words or language analysis usually requires a reindex (see `search-design` and `search-synchronization`). Query-time synonym or fuzziness changes do not. Know which kind of change you are making before promising a quick deploy.

## Inspecting analysis

Every serious engine can show the token stream for a text and an analyzer (Elasticsearch/OpenSearch `_analyze`; Meilisearch and Typesense expose searchable-field behavior through their settings and debug parameters; PostgreSQL `ts_debug`/`to_tsvector`). Use it before changing a synonym or analyzer: many "relevance" bugs are visible as token differences.
