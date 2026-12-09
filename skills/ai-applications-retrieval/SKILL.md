---
name: ai-applications-retrieval
description: "Design, debug and evaluate retrieval for model-powered applications: chunking, embedding, vector and hybrid search, metadata filters, reranking, context assembly, freshness, and citation/provenance. Use when answers miss known documents, retrieval is slow or stale, tenants or permissions must filter results, context is too large, or retrieval quality needs a measured baseline before changing anything."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ai-applications
  category: product-integrations
  kind: capability
---

# AI retrieval

## Purpose and activation

Build the stage that turns a query and a corpus into a small, ranked, attributable set of context items for a model. Retrieval quality is not one number: recall decides whether the right document can be found, ranking decides whether it reaches the prompt, filtering decides whether it is allowed, and assembly decides whether the model can use it.

Activate when:

- answers miss documents that are known to exist, or cite the wrong passage;
- retrieval latency, index size, or cost is the constraint;
- results cross tenants or permissions and must be filtered;
- the corpus changes and answers go stale;
- chunks are too large, too small, or split mid-thought;
- a reranker, hybrid search, or embedding-model change is proposed;
- context is truncated or the model ignores material in the middle;
- you need a retrieval baseline before tuning generation.

This skill owns the retrieval contract: chunk records, embedding identity, index choice, query transformation, candidate generation, filtering, reranking, context assembly, freshness, and provenance. It does not own the model call, the safety policy, or the storage engine internals.

## When not to use

- **The model call, streaming, retries, or structured output is the task.** Use `ai-applications-llm-integration`.
- **The question is whether a prompt injection in retrieved content can act.** Use `ai-applications-safety`; this skill supplies provenance and trust labels.
- **Index schema, migrations, query plans, or transaction isolation.** Use `database`, `database-migrations`, or `database-performance`; this skill chooses the retrieval contract.
- **Embedding or reranker model training and fine-tuning.** Out of scope; this skill selects and evaluates models.
- **A general search product for humans.** Use the search/UX guidance; this skill is about context for a model.
- **Dataset and metric design for the whole feature.** Use `ai-applications-evaluation`; this skill defines retrieval-specific measures.
- **The corpus is a live incident.** Stabilize and roll back first.

## Project discovery

Record evidence before changing anything.

| Area | Evidence to collect |
|---|---|
| Corpus | Source systems, document types, languages, size, update rate, deletion semantics, and what is personal or regulated. |
| Embedding | Model identifier, dimension, normalization, distance metric, max input tokens, and whether content is truncated. |
| Store and index | Engine and version, index type (flat, HNSW, IVF), distance operator, quantization, shard/tenant layout, and extension version. |
| Chunking | Splitter, size, overlap, boundary rules, metadata attached, and whether parent documents are retained. |
| Query path | Raw query, rewriting, expansion, filters, `k`, hybrid weights, reranker, and thresholds. |
| Filters | Tenant, permission, source, date, language, and whether filtering happens before or after ANN search. |
| Reranker | Model, candidate count, latency, and whether it is cross-encoder or fusion. |
| Assembly | Token budget, ordering, deduplication, citation format, and what is dropped first. |
| Freshness | Ingestion lag, reindex trigger, embedding-model migration state, and deletion propagation. |
| Evaluation | Query set, relevance labels, metrics, baseline, and how regressions are detected. |
| Operations | Latency percentiles, index size, cost per query, error rates, and who owns reindexing. |

If the embedding model or index version cannot be established, stop before recommending a change that depends on it.

## Workflow

1. **Define the task, not just the index.** Write the questions the retrieval must serve and the evidence that would count as a correct result. "Find related docs" is not a task; "answer policy questions with the clause that supports them" is.
2. **Establish a baseline.** Collect a query set with judged relevant IDs. Measure recall@k, MRR, nDCG, and latency before touching chunking or models. Without a baseline, a change is an opinion.
3. **Inspect the corpus.** Look at real documents: structure, tables, code, boilerplate, duplicates, stale versions, and access labels. Most retrieval bugs are corpus bugs.
4. **Design chunks.** Prefer structural boundaries (headings, sections, functions) over fixed windows. Keep enough context to be self-contained, attach stable IDs and source metadata, and store parent references for expansion. Record the token size and overlap.
5. **Choose the representation.** Dense embeddings for semantic paraphrase, sparse or lexical for exact identifiers and rare terms, or both. Record the embedding model and dimension as part of the index identity.
6. **Index deliberately.** Match the distance operator to the embedding normalization. Choose the index type from corpus size, update rate, and recall target. Understand that approximate indexes trade recall for speed. Filtering interacts badly with naive ANN; check the store's filtered-search behavior.
7. **Build the query path.** Normalize, optionally rewrite or expand, then retrieve candidates. Keep the original query for the final rerank.
8. **Filter at the right layer.** Enforce tenant and permission filters in the query, not in application code after retrieval. Never retrieve across a tenant boundary and then discard.
9. **Rerank narrowly.** Retrieve wide, rerank a bounded candidate set with a stronger model or fusion, and measure the gain against the extra latency.
10. **Assemble context.** Deduplicate, order by relevance and recency, respect the token budget, preserve source labels, and place the most important material where the model attends to it. Long context is not free and not uniformly used.
11. **Emit provenance.** Every item carries source ID, chunk ID, location, score, timestamp, and trust label so the answer can cite and the reviewer can audit.
12. **Handle freshness.** Define ingestion lag, incremental upsert, deletion propagation, and a re-embedding migration plan. Version the index so two embedding models never mix.
13. **Re-measure.** Compare against the baseline, report per-metric deltas, and state what regressed.

### The retrieval contract

Write the record shape down before choosing a store. A minimal contract:

```text
ChunkRecord {
  chunk_id      stable, content-derived or UUID
  source_id     document identity in the source system
  text          the exact text that was embedded
  embedding     vector + model_id + dimension + normalized?
  location      page, section, line range, URL
  metadata      tenant, acl labels, language, source type, created/updated
  trust         source-controlled | user-provided | tool-output | external
  hash          content hash for dedupe and re-embed decisions
}
```

Anything the answer must cite or filter on has to be in this record. If a field is missing, no amount of reranking can recover it.

### Design decisions

| Decision | Default | Change when |
|---|---|---|
| Chunk size | Structural section, within the embedding model's limit | Tables or code need larger units; FAQ needs smaller. |
| Overlap | Small, only at forced boundaries | Answers routinely straddle splits. |
| Dense vs. sparse | Dense first | Exact identifiers, names, or codes are common; then add lexical. |
| Hybrid fusion | Reciprocal-rank or weighted score | You have judged data showing one retriever dominates. |
| `k` retrieved | Wide enough for recall, bounded for latency | Reranker present; then retrieve wider and rerank narrow. |
| Filters | In the query, always | Never moved to post-processing for security. |
| Rerank | Off until recall is adequate | Ranking, not recall, is the measured problem. |
| Parent expansion | On for long documents | Chunk context is already self-contained. |

## Correctness, security and operations

- **One distance metric everywhere.** The operator, the embedding normalization, and the score interpretation must agree. Mixing cosine-normalized vectors with inner-product indexes silently changes ranking.
- **Embedding identity is part of the index.** Changing the model or dimension without a rebuild produces incomparable vectors. Store model name and version with every row.
- **Retrieval is an authorization boundary.** Apply tenant and permission filters inside the query. A post-filter after ANN search can both leak counts and return too few results.
- **Retrieved content is untrusted.** Label provenance and trust; never splice it into the instruction channel unquoted. Injection defense belongs to `ai-applications-safety`.
- **Poisoning is a corpus risk.** Anyone who can write to the corpus can influence future answers. Restrict ingestion, keep source attribution, and scan for instruction-like content.
- **Embeddings can leak.** They are derived from source text; treat the store with the same access control as the corpus, and do not embed secrets or unnecessary personal data.
- **Stale data is a correctness bug.** Deletions must propagate, and a superseded document must not outrank its replacement.
- **Cost and latency are retrieval properties.** Measure candidates scanned, rerank volume, and index size, not only final latency.
- **Version-dependent advice.** Index options, distance operators, and extension defaults differ by version. Name the version and the discovery command.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Right document never retrieved | Recall@k is low; the correct ID is absent from candidates. | Fix chunking, embedding, query expansion, or filters in that order; re-measure. |
| Retrieved but ranked low | The ID is in candidates but outside the final set. | Add or tune reranking, hybrid weight, or deduplication. |
| Chunk splits the answer | The supporting span crosses a boundary. | Use structural splits, overlap, or parent-document expansion. |
| Filter drops valid results | Result count is far below `k` with filters on. | Use filtered ANN or pre-filter; widen the candidate pool. |
| Cross-tenant leak | A result carries another tenant's ID. | Enforce the filter in the query and add an assertion test. |
| Stale or deleted content | Old text appears; deleted IDs still return. | Incremental upsert, delete propagation, index versioning. |
| Mixed embedding versions | Scores are not comparable across rows. | Rebuild into a new index and cut over atomically. |
| Context overflow | Truncated prompt or dropped citations. | Budget tokens, rank, deduplicate, and summarize. |
| Lost in the middle | The model ignores a chunk placed mid-context. | Reorder, trim, or restate the key passage near the question. |
| Reranker latency | p95 rises without a quality gain. | Reduce candidates, batch, cache, or drop the reranker. |
| Poisoned document | Injected instructions appear in retrieved text. | Quarantine the source, restrict ingestion, and re-scan the corpus. |

## Verification and completion criteria

- A judged query set exists, with a baseline measured before the change.
- Recall@k, ranking metric, and latency are reported per configuration, with deltas and confidence caveats.
- A tenant-isolation test returns only the caller's documents, including for an empty and an over-broad filter.
- A freshness test shows a new document appears and a deleted document disappears within the stated lag.
- Every context item has source, chunk, score, and timestamp provenance, and a citation can be resolved back to it.
- The token budget is enforced with an assertion, not a hope.
- The embedding model and dimension are recorded in the index metadata, and a mixed state is rejected.
- The checks that ran are reported with their result; unrun checks are labeled.
- Complete when the requester can state, from the record: what is indexed, how it is found, why it is allowed, how fresh it is, and how quality was measured.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- `ai-applications` — the family entry when the task spans retrieval and generation or needs a selection decision.
- `ai-applications-evaluation` for dataset and metric design beyond retrieval-specific measures.
- `ai-applications-safety` for injection, provenance trust, and exfiltration boundaries.
- `ai-applications-llm-integration` for context-window limits, prompt assembly, and structured output.
- `ai-applications-mcp` when the corpus is exposed through MCP resources.
- `database`, `database-migrations`, `database-performance` for the vector schema, indexes, and migration mechanics.
- `postgresql-schema` for the vector column, index DDL, and extension upgrade mechanics when PostgreSQL is the store.
- `search-engines` when the choice is between pgvector and a dedicated search or vector engine.
- `security-privacy` and `security-secrets` for data classification, retention, and what must not be embedded.
- `observability` and its children for retrieval metrics, traces, and cost.
- `testing` for fixtures, golden sets, and non-determinism handling.
- `api-design` when the retrieval endpoint is a public contract.

## External recommendations

None. The catalog lists no external recommendation for this skill; no external skill is required, bundled, or silently applied. Use the primary sources below and the installed store's documentation.

## Sources

- pgvector, *README* and *CHANGELOG* — HNSW and IVFFlat index types, exact vs. approximate search, distance operators, quantization, filtered-search behavior; latest release `1.0.0` (2026-12-08, requires PostgreSQL 15+, iterative HNSW scans on by default); `0.8.7` (2026-10-01) fixed CVE-2026-103484. Accessed 2026-12-09. https://github.com/pgvector/pgvector and https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md
- Muennighoff et al., *MTEB: Massive Text Embedding Benchmark* (EACL 2023, arXiv:2210.07316) — embedding quality varies by task; no single model dominates. Accessed 2026-12-08. https://arxiv.org/abs/2210.07316
- Liu et al., *Lost in the Middle: How Language Models Use Long Contexts* (TACL 2024, arXiv:2307.03172) — position-dependent use of long context. Accessed 2026-12-08. https://arxiv.org/abs/2307.03172
- OWASP Gen AI Security Project, *Top 10 for LLM Applications 2025* (v2.0, 2024-11-18), LLM08 Vector and Embedding Weaknesses — poisoning, inversion, and cross-tenant risk. Accessed 2026-12-08. https://genai.owasp.org/llm-top-10

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Pipeline design](references/pipeline-design.md) | Choosing chunking, embeddings, index, hybrid search, or filters. |
| [Context and provenance](references/context-and-provenance.md) | Reranking, token budgeting, ordering, citations, freshness, or trust labels. |
| [Retrieval evaluation](references/evaluation.md) | Building a judged query set and measuring recall, ranking, latency, and regressions. |
| [Failure modes](references/failure-modes.md) | A retrieval symptom needs a cause, a diagnostic query, and a fix. |
| [Sources](references/sources.md) | Checking the exact page, version, or date behind a claim. |
