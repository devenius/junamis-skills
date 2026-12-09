# Pipeline design

## Chunking

The chunk is the unit of retrieval, citation, and often authorization. Choose deliberately.

- **Prefer structure.** Split on headings, sections, functions, classes, or table rows before falling back to a token window. A chunk that starts mid-sentence embeds poorly and cites worse.
- **Keep chunks self-contained.** Include the heading path or a short prefix so "the limit is 30 days" carries what it applies to. This costs tokens but improves both embedding and answer quality.
- **Respect the embedding model's input limit.** Text beyond it is silently truncated by many models. Check the limit and measure the token length.
- **Overlap only where boundaries are forced.** Overlap duplicates content and inflates the index; use it for sliding windows, not for clean sections.
- **Handle special content separately.** Tables, code, transcripts, and PDFs with columns need their own rules. A naive text splitter mangles all four.
- **Store the parent.** Keep a pointer to the full document or section so a hit can be expanded before generation.
- **Version the chunker.** A chunking change invalidates the index; record the chunker version in metadata.

## Embeddings

- **Record identity.** Model name, version, dimension, normalization, and max tokens belong to the index, not to a comment.
- **Query and document must use the same model and instruction convention.** Some models expect different prefixes for queries and passages; getting this wrong degrades recall quietly.
- **Normalize consistently with the distance metric.** Cosine on normalized vectors, or inner product on normalized vectors, are not interchangeable with Euclidean.
- **Benchmark on your own data.** Public leaderboards such as MTEB show that no single model dominates across tasks; they are a starting point, not a decision.
- **Re-embedding is a migration.** Build a new index, evaluate it, and cut over atomically. Never mix vectors from two models in one index.
- **Deduplicate by content hash.** Identical text should not be embedded twice.

## Indexing

- **Exact search** is the baseline: perfect recall, linear cost. Fine for small corpora and for measuring what an approximate index loses.
- **HNSW** builds a proximity graph, supports incremental inserts, and has no training step. It trades recall for speed through query-time search parameters.
- **IVFFlat** clusters vectors and scans the nearest lists. It needs representative data at build time and a probe setting at query time; recall depends on both.
- **Tune against a recall target, not defaults.** Measure recall@k versus latency for several settings of the search parameters.
- **Filtering interacts with ANN.** Post-filtering after an approximate scan can return too few rows or leak counts. Prefer stores that support filtered search, and test the worst-case filter.
- **Quantization** reduces memory and can reduce recall. Measure the quality loss on your query set before adopting it.
- **Version and back up the index.** A rebuild is expensive; a corrupt index is an outage.

### pgvector specifics

Read the installed version before recommending anything: `SELECT extversion FROM pg_extension WHERE extname = 'vector';`. pgvector 1.0.0 (released 2026-12-08) requires PostgreSQL 15+ and turns iterative HNSW scans on by default; 0.8.x does not. Managed providers often lag.

- **Index choice.** HNSW gives better recall and supports incremental inserts with no training step, at the cost of memory and build time. IVFFlat builds faster and uses less memory, but needs representative data at build time and an explicit `lists`/`probes` choice; recall degrades when the table outgrows the build distribution. Default to HNSW unless build time or memory is the constraint.
- **Distance operator.** Match the opclass and operator to the embedding: `vector_cosine_ops`/`<=>` for cosine, `vector_l2_ops`/`<->` for Euclidean, `vector_ip_ops`/`<#>` for inner product (a negated score). A mismatch reorders results silently.
- **Quantization.** `halfvec` halves storage; `bit` and `sparsevec` fit binary and sparse data. Each trades recall for memory, so measure recall@k on your judged set before changing the index type.
- **Filtered search.** A `WHERE` clause applied after the ANN scan can return fewer than `k` rows. The 1.0 iterative scan refills the candidate set, which fixes short results but can make a selective filter much slower. Tune `hnsw.ef_search` and the iterative-scan settings, and test the worst-case filter.
- **Upgrade and CVE procedure.** Record the installed and packaged versions, upgrade the extension (`ALTER EXTENSION vector UPDATE`), restart if the shared library changed, and reindex when the release notes require it. 0.8.7 (2026-10-01) fixed CVE-2026-103484; confirm the deployed version is at or above the fix, and re-measure recall after any upgrade.

## Hybrid search

Dense retrieval captures paraphrase; lexical retrieval captures exact tokens such as error codes, names, and IDs. Combine when both matter.

- **Fuse ranked lists**, for example with reciprocal-rank fusion, rather than adding raw scores from incomparable scales.
- **Normalize per retriever** if you must combine scores; document the method.
- **Tune the weights on judged queries**, not intuition.
- **Deduplicate by chunk ID** before reranking.
- **Keep one source of truth for filters** across both retrievers, or one branch will leak.

## Metadata filters

- Tenant, ACL, source, language, date, and document type are filter dimensions.
- **Security filters go inside the query.** Assert in a test that a cross-tenant query returns nothing.
- **Keep filterable fields indexed and typed.** A string date does not range-filter correctly.
- **Watch selectivity.** A filter that matches almost nothing makes approximate search return few results; a filter that matches everything costs nothing.
- **Do not encode permissions in free text metadata.** Use explicit labels that the query layer understands.

## Query transformation

- **Rewriting** resolves pronouns and context from the conversation. Keep the original for the final rerank and for logging.
- **Expansion** adds synonyms or sub-questions; it can also drift from the user's intent. Measure both recall and precision.
- **Decomposition** splits multi-part questions. Each part retrieves separately, then results merge.
- **HyDE or generated answers** can improve recall but add latency and a hallucination risk; treat as an option to measure, not a default.

## Ingestion and freshness

- Upsert by source ID plus content hash; skip unchanged content to avoid re-embedding.
- Propagate deletions and permission changes, not just inserts.
- Track ingestion lag and expose it; a stale index should be visible.
- Keep the raw document and the chunk so provenance can be resolved after reindexing.
