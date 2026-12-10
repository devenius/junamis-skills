# Framing and routing a search problem

Load this when a request is broad, when the user says "search is bad", or when you must decide which search capability applies.

## 1. Start from the information need, not the technology

For each representative query, write down:

- **the query** as a user would type it, including misspellings and mixed languages;
- **the ideal result** (a specific document, a ranked list, a facet set, or "nothing, with a useful message");
- **the failure** the user experiences today: no results, wrong order, stale data, too many results, leaked results;
- **the class**: navigational, known-item lookup, exploratory, comparison, support/troubleshooting, geospatial, or autocomplete.

A query class is a design constraint. Navigational queries want the exact item first and tolerate little fuzziness on IDs. Exploratory queries want recall, facets and diversity. Autocomplete wants prefix behavior and low latency more than deep ranking. Do not tune one global configuration as if all classes were the same.

## 2. Split every requirement across three layers

| Layer | Owns | Typical changes |
|---|---|---|
| Index | Documents, fields, analysis, filterable/sortable/facetable attributes, storage, aliases | Mapping change, analyzer change, new field, reindex |
| Query | Parsing, normalization, synonym/typo expansion, filters, pagination, timeout | Query template, filter clause, fuzziness, prefix rule |
| Ranking | Score signals, boosts, functions, reranking, business rules | Field weights, decay, `minimum_should_match`, rescore window |

A requirement usually names one layer and hides another. "Search should ignore accents" is analysis (index) plus query normalization. "In-stock items first" is ranking, but only if `in_stock` is a filter/field that actually exists in the index. "Search must be fast" is a query-shape and pagination problem before it is a hardware problem.

## 3. Establish the corpus and the truth

- What is the unit? A row, an aggregate, a product, an article, a chunk of a document?
- What is the stable identifier, and is it the same across the source and the index?
- What does "deleted" mean: hard delete, soft delete, archived, or hidden by permission?
- Which fields match text, which filter, which sort, which facet, which only display?
- Which languages and scripts must be analyzed?
- How large is it now, and how fast does it change?

If the source of truth and deletion semantics are unclear, stop. Synchronization cannot be correct against an undefined truth.

## 4. Decide the minimal system

Ask in order:

1. Can the primary database answer these queries acceptably with full-text search and ordinary indexes? If yes, a second datastore adds more failure modes than it removes.
2. If not, is the gap relevance, scale, latency, multi-language analysis, facets, typo tolerance, autocomplete or operational isolation? Name the gap.
3. Does a managed service fit residency, cost and latency constraints, or must the team operate the cluster?
4. Is semantic/vector retrieval actually required, or is it being added because it is fashionable? If required, how will lexical and semantic gains be measured separately?

## 5. Route to the smallest child

| Symptom | Likely owner |
|---|---|
| Wrong documents in the index, bad tokenization, wrong field types, facet/permission filter shape, index lifecycle | `search-design` |
| "Which engine?", version differences, cluster sizing, operational comparison | `search-engines` |
| Right documents exist but order is poor, synonyms/typos, no way to prove improvement | `search-relevance` |
| Results lag edits, deletes reappear, reindex needed, drift between DB and index | `search-synchronization` |
| Redis Query Engine index, `FT.*` query dialect, aggregation, vector search or index diagnostics | `redis-search` |
| It spans all of the above or the need is not yet clear | this family (`search`) |

Name the rejected children and why. "No `search-relevance` yet because the index is missing 20% of documents" is a decision that prevents wasted tuning.

## 6. Write the acceptance check before the design

Examples of measurable checks:

- "For the 50 labeled queries, at least 45 return the expected item in the top 3."
- "A product edited in the admin UI is searchable within 60 seconds, verified by an automated edit→poll test."
- "A user from tenant A receives zero hits and zero facet counts for tenant B documents."
- "p95 search latency stays under 200 ms at the production query mix on a staging cluster of the same shape."

If the user cannot state an acceptance check, propose one and confirm it. Without it, "better search" cannot be proven.
