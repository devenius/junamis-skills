# Querying

## When to load this reference

Load when writing `FT.SEARCH` or `FT.AGGREGATE`, debugging query syntax, choosing a dialect, paginating, sorting, aggregating, or running KNN and hybrid vector queries.

## Query syntax

| Construct | Example | Meaning |
|---|---|---|
| Term | `redis` | Tokenized match on all TEXT fields. |
| Field | `@title:redis` | Restrict to one attribute. |
| Phrase | `@title:"query engine"` | Adjacent tokens; `SLOP` allows gaps. |
| Prefix | `@title:eng*` | Prefix match; cost grows with the prefix wildcard. |
| Fuzzy | `%redis%` | Levenshtein-style match; bound it, it is expensive. |
| Tag | `@category:{books}` | Exact tag. |
| Tag union | `@category:{books \| games}` | Escape `|` inside a tag value. |
| Numeric range | `@price:[10 20]` | Inclusive; `(` for exclusive. |
| Numeric unbounded | `@ts:[-inf +inf]` | All values present in the field. |
| Geo radius | `@loc:[13.36 38.11 50 km]` | `lon lat radius unit`. |
| Negation | `-@status:{draft}` | Exclude. |
| Optional | `~@subtitle:foo` | Boosts but does not require. |
| Group | `(@a:1 \| @b:2) @c:3` | Combine with parentheses. |
| Wildcard | `*` | All indexed documents; cheap only with the right index options. |

Escape punctuation and spaces in user input. Concatenating raw input into a query is an injection risk, exactly like SQL string building.

## FT.SEARCH essentials

```text
FT.SEARCH <index> <query>
  [NOCONTENT] [VERBATIM] [NOSTOPWORDS]
  [WITHSCORES] [WITHPAYLOADS] [WITHSORTKEYS]
  [FILTER <numeric> <min> <max>] [GEOFILTER <field> <lon> <lat> <radius> <unit>]
  [INKEYS <count> <key> ...] [INFIELDS <count> <field> ...]
  [RETURN <count> <field> [AS <name>] ...]
  [SUMMARIZE] [HIGHLIGHT] [SLOP <n>] [TIMEOUT <ms>] [INORDER]
  [LANGUAGE <lang>] [EXPANDER <fn>] [SCORER <fn>] [EXPLAINSCORE]
  [PAYLOAD <payload>] [SORTBY <field> [ASC | DESC]]
  [LIMIT <offset> <num>] [PARAMS <count> <name> <value> ...] [DIALECT <n>]
```

- Response is the total count followed by key/value pairs, or only keys with `NOCONTENT`.
- `RETURN` limits payload and is the first optimization for wide documents.
- `FILTER` and `GEOFILTER` apply to numeric and geo attributes after the text match.
- `INKEYS` restricts to specific keys but is bounded; do not pass thousands.
- `TIMEOUT` returns partial results with a flag when exceeded; handle that in the client.

## FT.AGGREGATE pipeline

```text
FT.AGGREGATE <index> <query>
  [LOAD <count> <field> [AS <name>] ...]
  [APPLY <expr> AS <name>]
  [GROUPBY <count> <field> ... [REDUCE <fn> <count> <arg> ... [AS <name>]] ...]
  [SORTBY <count> <field> [ASC | DESC] ...]
  [FILTER <expr>]
  [LIMIT <offset> <num>]
  [PARAMS <count> <name> <value> ...] [DIALECT <n>]
```

`GROUPBY` without `REDUCE` returns distinct groups. Common reducers include `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `TOLIST`, `QUANTILE` and `COUNT_DISTINCT`; confirm the names for the installed version. `APPLY` evaluates expressions over loaded fields, for example `APPLY "@price * @qty" AS total`.

## Dialect

| Dialect | Introduced | Adds | Watch out for |
|---|---|---|---|
| 1 | Legacy default | Classic query syntax | Strict escaping; no `KNN`, no parameter binding. |
| 2 | RediSearch 2.4 | `PARAMS` binding, `KNN`, newer syntax | Different escaping and parameter handling. |

Pass `DIALECT` in every query instead of relying on the server default. Store the dialect beside the query in code and tests so an upgrade cannot silently change parsing.

## Pagination and cursors

- `LIMIT offset num` is simplest but the server still walks the skipped results. Deep offsets are slow and capped.
- `FT.AGGREGATE ... WITHCURSOR [COUNT <read size>] [MAXIDLE <ms>]` returns a cursor id.
- Read with `FT.CURSOR READ <index> <cursor> [COUNT <n>]`; release with `FT.CURSOR DEL <index> <cursor>`.
- Cursors hold server resources; always bound the idle time and delete them in a `finally` path.
- Keyset pagination on a sortable field (`@ts:[... ]` after the last seen value) avoids both deep offsets and cursors when the sort key is unique enough.

## Sorting

- `SORTBY <field>` is fast only when the field is `SORTABLE`.
- Vector queries return a distance alias; `SORTBY <alias>` orders by similarity.
- Add a secondary sort key for deterministic pages when the primary key can tie.
- Sorting by a TEXT field is allowed only when sortable and is rarely what you want; use a TAG or NUMERIC ordering field.

## KNN and hybrid vector search

```text
FT.CREATE idx:doc ON HASH PREFIX 1 doc: SCHEMA
  embedding VECTOR HNSW 6 TYPE FLOAT32 DIM 384 DISTANCE_METRIC COSINE

FT.SEARCH idx:doc "*=>[KNN 10 @embedding \$q AS dist]" \
  PARAMS 2 q <binary-vector> SORTBY dist RETURN 2 dist title DIALECT 2

FT.SEARCH idx:doc "(@tenant:{t1})=>[KNN 10 @embedding \$q AS dist]" \
  PARAMS 2 q <binary-vector> SORTBY dist DIALECT 2
```

Rules:

- The vector must be raw binary of the declared `TYPE` and `DIM`, not JSON text.
- `DISTANCE_METRIC` must match how the embedding was trained (`COSINE`, `IP`, `L2`).
- `FLAT` is exact and simple; `HNSW` is approximate and tunes `M`, `EF_CONSTRUCTION` and query-time `EF_RUNTIME`.
- Hybrid filters run before the KNN stage; a filter that matches few documents changes both recall and cost.
- Measure recall against a brute-force fixture before trusting an approximate index.

## Correctness checks for a query set

1. Run each query against a fixture with exact matches, near misses and excluded documents.
2. Assert the returned IDs, not only the count.
3. Check the total count separately from the page.
4. Confirm sort order and ties.
5. Run the query with the client's real escaping and parameters.
6. Record the dialect and version with the expected output.
