# Aggregation, vectors and raw queries

## When to load this reference

Load when a query must group or compute, rank by embedding similarity, or leave the typed API. All syntax is Query Engine syntax; the OM wrapper only covers a subset.

## Aggregation

`FT.AGGREGATE` runs over the index and returns rows, not documents.

```bash
FT.AGGREGATE product-idx '*'
  GROUPBY 1 @category
  REDUCE COUNT 0 AS n
  REDUCE AVG 1 @price AS avg_price
  SORTBY 2 @avg_price DESC
  LIMIT 0 10
```

- `GROUPBY n @field...` groups by one or more fields; n counts arguments.
- `REDUCE` functions include `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `COUNT_DISTINCT`, `TOLIST`, `QUANTILE`, `STDDEV` (availability depends on version).
- `APPLY` computes expressions; `SORTBY`, `LIMIT`, `FILTER` refine.
- `WITHCURSOR` returns a cursor for large result sets; `COUNT` alone returns a total.
- Aggregation over JSON uses the same path expressions as search.
- The OM wrappers are partial. If the mapper lacks the reducer or clause, use the raw command against the same index.

Cost: group-by over a low-selectivity filter materializes many rows. Add a filter first and measure.

## Vector search

Index definition (conceptually):

```
FT.CREATE product-idx ON JSON PREFIX 1 catalog:product:
  SCHEMA $.name AS name TEXT
         $.embedding AS embedding VECTOR HNSW 6
           TYPE FLOAT32 DIM 768 DISTANCE_METRIC COSINE
```

Query:

```bash
FT.SEARCH product-idx '*=>[KNN 10 @embedding $vec AS score]'
  PARAMS 2 vec "<binary vector>"
  SORTBY score
  RETURN 2 name score
  DIALECT 2
```

- `KNN k @field $param AS score` is a clause; combine with a filter: `@category:{books}=>[KNN 10 @embedding $vec AS score]`.
- `k` is the number returned, not the candidate list. `EF_RUNTIME` tunes the candidate list at query time.
- The distance metric decides score direction: cosine distance is lower-is-better; similarity is higher-is-better.
- The vector must be the declared dimension and type (often FLOAT32 binary). The OM may serialize it for you; verify.
- Do not return the vector itself in list payloads.

OM notes:

- Spring provides `@Vectorize` and vector fields; .NET supports `Vector<T>` and float arrays with a vectorizer; Python 1.2 depends on RedisVL for vector helpers; Node support is limited by its old client (verify against the installed package).
- Embeddings come from an external model. Keep model name, dimension and metric with the index definition; changing the model requires a new index and a re-embed.

## Raw escape hatch by implementation

| Implementation | How to run raw |
|---|---|
| Python | Use the client on `Meta.database` and call `ft(index).search(...)` or `execute_command` |
| Node | Use the underlying node-redis client; `redis.ft` if available in the pinned version |
| .NET | `provider.Connection` / `IDatabase.Execute` |
| Spring | Redis template / `EntityStream` raw methods, or the native connection |

Rules:

1. Escape every user value; prefer `PARAMS` for values.
2. Keep raw queries in one module, each with the index name and the reason.
3. Return to the typed API for writes and simple reads.
4. Test the raw query with `FT.EXPLAIN` before trusting it.

## Comparison workflow

1. Write the typed query and capture ids.
2. Write the raw equivalent.
3. Compare ids on the same fixture.
4. Profile both.
5. If they differ, fix the typed query or document why the raw one is the source of truth.

## Common mistakes

- Grouping by a non-sortable or TEXT field and getting tokenized groups.
- Forgetting `DIALECT` for vector queries.
- Mixing up `k` with the candidate list size.
- Filtering after KNN when filtering first would be cheaper and more correct.
- Silently changing the embedding model without re-indexing.
- Building raw queries with string interpolation of user input.
