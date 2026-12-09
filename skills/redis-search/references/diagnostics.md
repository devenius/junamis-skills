# Diagnostics

## When to load this reference

Load when reading `FT.INFO`, `FT.PROFILE` or `FT.EXPLAIN`, when an index returns wrong or missing documents, or when a query is slower than its budget.

## Command set

| Command | Answers |
|---|---|
| `FT._LIST` | Which indexes exist (internal listing command). |
| `FT.INFO <index>` | Schema, document count, indexing state, failures, memory, per-field stats. |
| `FT.PROFILE <index> SEARCH \| AGGREGATE QUERY <query> [LIMITED]` | Coordinator and shard timing plus the result processor chain. |
| `FT.EXPLAIN <index> <query>` | The query iterator tree the engine will execute. |
| `FT.EXPLAINCLI <index> <query>` | The same tree, indented for a terminal. |
| `FT.SPELLCHECK <index> <query>` | Spelling suggestions from the index dictionary. |
| `FT.SYNUPDATE` / `FT.SYNDUMP` | Synonym groups and their contents. |
| `SLOWLOG GET <n>` | Server-side slow commands, including slow `FT.*`. |
| `INFO commandstats` | Aggregate call and time counters per command. |

## Reading FT.INFO

Fields to record and compare over time:

- `index_name`, `index_options` and `index_definition` (prefixes, default language, default score, dialect if exposed).
- `attributes`: field list, types and flags. Compare against the intended schema.
- `num_docs`: documents successfully indexed.
- `num_records`, `inverted_sz_mb`, `vector_index_sz_mb`, `total_indexing_time`, `total_index_memory_sz_mb`: size and cost.
- `indexing`: whether a background scan is running; `percent_indexed`.
- `hash_indexing_failures`: documents that matched the prefix but could not be indexed.
- `number_of_uses`, `cleaning`, `gc_stats`: maintenance state.
- Per-field statistics that expose cardinality outliers.

`num_docs` below the number of prefix-matched keys, or a non-zero `hash_indexing_failures`, points at a schema or value-shape mismatch, not at the query.

## Reading FT.PROFILE

`FT.PROFILE` wraps a real query and reports:

- the coordinator and per-shard timings in a Cluster or multi-shard deployment;
- the iterator tree, which is where you see whether a filter was pushed down or a wildcard scanned everything;
- the result processors, which show sorting and paging cost;
- warnings when the query hit a timeout.

Use `LIMITED` to profile without materializing the full result set. Profile the exact query the application sends, including dialect and parameters.

## Reading FT.EXPLAIN

The explain tree shows unions, intersections, numeric/geo iterators, wildcard iterators and tag iterators. A `WILDCARD` node over a large keyspace, a leading `%fuzzy%`, or a union of many tag values explains most latency. If the tree does not match the intended filter, the problem is the query string or escaping, not the index.

## Triage

| Symptom | First checks | Likely cause |
|---|---|---|
| Zero results with data present | Prefix, `ON`, field type, dialect, escaping, `num_docs` | Index scoped wrong or documents not indexed. |
| Fewer results than keys | `hash_indexing_failures`, `num_docs`, field type | Value shape does not match the declared type. |
| Results include wrong documents | `FT.EXPLAIN`, prefix overlap | Index matches another key family. |
| Stale results after update | Indexing lag, `FT.INFO indexing` | Background indexing still running, or the update went to a different key. |
| Slow text query | `FT.PROFILE`, `FT.EXPLAIN` | Leading wildcard, fuzzy, broad union, huge phrase slop. |
| Slow sorted query | `SORTABLE` flags, profile processors | Sorting a non-sortable or high-cardinality field. |
| Slow vector query | `EF_RUNTIME`, filter selectivity, dimension | Approximate search tuning or too many candidates. |
| Cursor leak | `FT.INFO` cursor-related counters, client code | Cursors not deleted; unbounded `MAXIDLE`. |
| Timeout / partial results | `TIMEOUT`, profile warnings, server load | Query too broad or server saturated. |
| Memory growth | `total_index_memory_sz_mb`, field count | Over-indexing or vector dimension. |

## Error messages

- `Unknown index name` or `no such index`: the index is missing, misspelled, or on a different shard.
- `Syntax error`: unescaped punctuation, unbalanced parentheses, or wrong dialect.
- `Invalid vector blob` / dimension errors: wrong binary encoding or `DIM`.
- `Index already exists`: use a versioned name or `FT.ALIASUPDATE`.
- `Could not create index`: schema limit, invalid field option or unsupported type for the version.

Treat every error as version-specific: quote the full reply in the report and check the command page for the installed release.

## Baseline for a change

Before altering a schema or query, capture: version, `FT.INFO` summary, the critical queries with `FT.PROFILE`, slow-log window and p99 from the server or client. After the change, repeat the same capture and compare. An improvement claim without a before/after baseline is not evidence.

## Safe diagnostics

- Do not run unbounded `FT.SEARCH idx *` against production; use `LIMIT 0 0` for a count.
- `FT.DROPINDEX ... DD` is destructive; diagnostics never need it.
- Profile on a replica or in a lab when the query is heavy.
- Query text and returned fields can contain personal data; scrub them before sharing logs.
