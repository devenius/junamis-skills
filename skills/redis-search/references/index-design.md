# Index design

## When to load this reference

Load when writing or changing an `FT.CREATE` command, choosing between Hash and JSON documents, scoping an index with prefixes or filters, selecting field options, or planning an alias-based rebuild.

## FT.CREATE shape

```text
FT.CREATE <index> [ON <HASH | JSON>] [PREFIX <count> <prefix> ...]
  [FILTER <expression>] [LANGUAGE <lang>] [LANGUAGE_FIELD <field>]
  [SCORE <default>] [SCORE_FIELD <field>] [PAYLOAD_FIELD <field>]
  [MAXTEXTFIELDS] [TEMPORARY <seconds>] [NOOFFSETS] [NOHL] [NOFIELDS]
  [NOFREQS] [STOPWORDS <count> <word> ...] [SKIPINITIALSCAN]
  [INDEXALL <ENABLE | DISABLE>]
  SCHEMA <field> [AS <alias>] <TEXT | TAG | NUMERIC | GEO | GEOSHAPE | VECTOR>
  [WITHSUFFIXTRIE] [INDEXEMPTY] [INDEXMISSING] [SORTABLE [UNF]] [NOINDEX] ...
```

Defaults to verify on the installed version: `ON HASH`, `PREFIX 1 *`, English language, default stopwords, indexing of pre-existing keys unless `SKIPINITIALSCAN`.

## Hash versus JSON

| Question | Hash | JSON |
|---|---|---|
| Are documents flat? | Natural fit | Also works with paths to scalars |
| Nested objects or arrays? | Encode manually | Native, index array elements |
| Partial update? | `HSET`/`HDEL` one field | `JSON.SET` one path |
| Multi-value field? | Limited | Arrays index as multiple values |
| Field name | Hash field | JSON path, alias with `AS` |
| Portability | Widest | Depends on the deployment's JSON support |

A prefix may match both Hash and JSON keys; `ON` selects which are indexed. Confirm the source keys are the expected type before trusting counts.

## Scoping

- `PREFIX <count> <prefix> ...` restricts indexing to matching keys and is the primary tenant/environment boundary. The default `*` indexes everything, including keys you did not intend.
- `FILTER <expression>` applies the aggregation expression language at indexing time. It can reference `@__key` and document fields, for example `FILTER 'startswith(@__key, "post:")'` or `FILTER '@published == true'`.
- Prefix and filter combine. Prefer prefix for cheap key scoping and filter only for content predicates.
- In Cluster, keys matching an index must map to the shard that serves the index. Align the prefix or hash tag deliberately, and confirm the deployment's coordinator support before assuming an index spans shards.

## Field options

| Option | Applies to | Effect / cost |
|---|---|---|
| `AS <alias>` | Any | Stable query name, especially for long JSON paths. |
| `SORTABLE` | TEXT, TAG, NUMERIC, GEO | Enables fast `SORTBY`; adds memory. |
| `UNF` | `SORTABLE` on Hash | Keeps the original form instead of normalizing. Implicit for JSON. |
| `NOINDEX` | Any | Stores for sort/return but does not index; useful with `SORTABLE`. |
| `WITHSUFFIXTRIE` | TEXT, TAG | Optimizes contains/suffix queries; extra memory. |
| `INDEXEMPTY` | TEXT, TAG | Makes empty strings searchable. |
| `INDEXMISSING` | Any | Allows querying documents that lack the field. |
| `NOSTEM` | TEXT | Disables stemming, for names or codes. |
| `PHONETIC <matcher>` | TEXT | Phonetic matching; language-specific matcher. |
| `WEIGHT <n>` | TEXT | Field importance during scoring. |
| `SEPARATOR <char>` | TAG | Splits one value into tags; default `,`. |
| `CASESENSITIVE` | TAG | Preserves case instead of lowercasing. |

Every indexed field increases memory and write cost. Index a field only if it is searched, filtered, sorted or grouped.

## Schema limits

The Query Engine caps attributes per schema and text attributes separately (historically 1024 attributes, 128 TEXT, fewer on 32-bit builds). Exceeding the cap fails creation or forces `MAXTEXTFIELDS`. Check the installed version rather than assuming.

## Aliases and rebuild

Use a stable alias in application code and a versioned index name behind it.

1. Create `idx:orders:v2` with the new schema and the same prefix.
2. Wait until `FT.INFO idx:orders:v2` shows indexing complete and `num_docs` matches expectation.
3. Compare sampled queries and `FT.SEARCH ... LIMIT 0 0` counts against the old index.
4. `FT.ALIASUPDATE orders idx:orders:v2` (or `FT.ALIASADD` the first time).
5. Keep `idx:orders:v1` until the rollback window closes, then `FT.DROPINDEX idx:orders:v1`.

`FT.ALTER <index> SCHEMA ADD <field>` can add fields but does not let you change existing field options or remove fields; a true schema change is a rebuild. `FT.DROPINDEX` removes only the index by default; `DD` also deletes the source documents. Never use `DD` on a live index.

## Temporary and memory-conscious indexes

- `TEMPORARY <seconds>` creates an index that expires after inactivity; use `SKIPINITIALSCAN` when creating many short-lived indexes.
- `NOOFFSETS`, `NOHL`, `NOFIELDS` and `NOFREQS` trade features for memory. Choose them deliberately: losing offsets loses exact phrase and highlight support.
- Index memory is separate from dataset memory. Measure it with `FT.INFO` and include it in the Redis capacity budget owned by `redis-operations`.

## Pre-flight checklist

- [ ] Version and Query Engine availability confirmed.
- [ ] One document family per index, or a documented reason for mixing.
- [ ] Prefix and hash tag match the key contract.
- [ ] Every field is used; types match the stored values.
- [ ] Sort fields are `SORTABLE`.
- [ ] Dialect is pinned for queries.
- [ ] Rebuild procedure and rollback are written down.
- [ ] Memory estimate is handed to `redis-operations`.
