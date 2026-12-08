# Index design details

Load when defining fields, analyzers, facets, autocomplete or pagination.

## Document modeling

- **One unit per document.** Decide whether the unit is an entity, an aggregate, or a chunk. A product with 200 variants should not become 200 unrelated documents unless variants are independently searchable and purchasable.
- **Denormalize for retrieval.** Search documents are read-optimized: copy the display fields, category labels and permission terms into the document even if they live elsewhere in the source. The cost is reindexing when they change.
- **Keep identifiers immutable.** The document ID must be stable across updates. If the natural key can change, derive an immutable surrogate.
- **Model nested data deliberately.** Nested preserves correlation between an object's fields but multiplies storage and query cost. Flattened is cheaper but "color=red AND size=XL" can match different variants. Choose based on the actual filter semantics.
- **Explicit over dynamic.** Disable or constrain dynamic mapping. An unexpected field can change type inference, inflate the index, or break a query.

## Field roles and multi-fields

A single source field often needs several indexed representations:

- `title` as `text` with the language analyzer for matching;
- `title.keyword` for exact match, sorting and aggregations;
- `title.edge` with an edge n-gram analyzer for autocomplete;
- `title.sort` with a collation normalizer if locale-aware sorting matters.

Only index what you query. Display-only fields can be stored but not indexed. High-cardinality text that is never searched costs index size and merge time.

## Analyzers

Build analysis explicitly and inspect it:

1. Choose the language or a language-appropriate analyzer.
2. Decide case folding, accent folding, stemming, stop words and punctuation handling.
3. Add synonyms at the right time (index vs query; see `search-relevance` for the tradeoff).
4. For autocomplete, choose edge n-grams or a completion field at index time and a simpler analyzer at query time.
5. Inspect the token stream for representative documents and queries before indexing a large corpus.
6. Record the analyzer names and settings in the mapping; changing them later is a reindex.

Common defects: stemming that collapses distinct product names; stop words that remove meaningful short terms; an index analyzer that lowercases but a query analyzer that does not (or the reverse); mixed-language documents analyzed as one language.

## Facets and filters

- Facet/filter fields must be `keyword` (or numeric/boolean/date) with doc values; analyzed text cannot be aggregated meaningfully.
- Bound cardinality and the number of returned facet values. High-cardinality facets are expensive and often useless in the UI.
- Decide whether counts are exhaustive or approximate, and say so in the UI if approximate.
- Facets must be computed after the permission filter. A facet count is an information leak even when the hit list is empty.
- Filter arrays by exact value with the right operator (`term`/exact vs word-level partial). Know which operator the engine's `:` syntax means.

## Autocomplete

Options, in rough order of complexity:

1. Prefix search on the last token (cheap; available in Typesense with `prefix`, Meilisearch prefix search, PostgreSQL `:*`).
2. Edge n-grams in a dedicated field (flexible; larger index).
3. A completion/suggest field (fast; less flexible ranking).
4. A separate suggestion index built from query logs (best relevance; most operational work).

Whichever is chosen: debounce input, cap result count, and never let autocomplete run the full ranking pipeline with unlimited fuzziness on every keystroke.

## Pagination

- Offset pagination (`from`/`size`, `offset`/`limit`, `page`/`per_page`) is simple but gets slower and less stable with depth.
- Cursor pagination (`search_after` plus a stable sort, keyset pagination in SQL) is efficient and stable; it requires a deterministic sort with a unique tie-breaker.
- Know the engine's result window: Elasticsearch/OpenSearch default `index.max_result_window` is 10000; Meilisearch `pagination.maxTotalHits` defaults to 1000; Typesense defaults to 10 hits per page with a server-side per-page cap. Verify these on the installed version rather than trusting memory.
- When users need more than the window, provide an export or a narrowed filter, not a bigger offset.
