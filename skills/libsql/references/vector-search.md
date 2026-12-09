# Vector search

libSQL adds a native vector column type and an approximate-nearest-neighbour index on top of SQLite. The exact DDL and query functions are version-dependent: confirm them in the libSQL documentation for the version you run instead of copying an example from an older blog post.

## When it fits

- The data already lives in libSQL and you want embeddings beside the rows.
- The dataset is modest enough for one machine, or you accept approximate recall.
- Filtering is simple and can be combined with the vector search without destroying recall.

## When it does not

- Very large or distributed indexes; use a dedicated vector database or a search engine (see `search-engines`).
- Complex hybrid ranking with many filters.
- You need the index to be a strict guarantee rather than approximate.

## Design

- Store the embedding with the source row and a stable id; keep the model name and dimension in the schema.
- Choose the distance metric deliberately (cosine versus Euclidean) and keep it consistent between ingest and query.
- Normalize vectors if the metric assumes it.
- Set the dimension to match the model exactly; a mismatch fails at insert or query time.
- Keep metadata you filter on in ordinary indexed columns.
- Version the embedding model: re-embedding changes every vector.

## Measuring

- Build a small labelled query set with known relevant rows.
- Compare index results against a brute-force scan for recall.
- Measure p50/p95 latency at your real row count, not a toy one.
- Test the filter combinations you actually use; filtered ANN is where recall usually drops.
- Record the numbers in the repository so a future upgrade can be compared.

## Operations

- Rebuilding the index costs time and disk; plan for it on model changes.
- Backups include the index; verify restore still answers queries.
- Monitor index size and query latency as rows grow.
- If the index is ignored, read the query plan and check that the query shape matches what the index supports.

## Alternative

The `sqlite-vec` extension is a portable option for plain SQLite. Prefer the native type when you already run libSQL, and prefer an extension when you need to stay on stock SQLite. Do not mix two vector mechanisms in one table without a reason.
