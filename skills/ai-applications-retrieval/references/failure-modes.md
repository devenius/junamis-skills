# Failure modes

Retrieval-specific diagnostics. Start from the symptom, then check the earliest stage that could produce it.

## Diagnostic order

```
corpus → chunk → embed → index → query → filter → retrieve → rerank → assemble → generate
```

Check left to right. A generation fix cannot repair a chunk that was never indexed.

## Symptom table

### The known document is never returned

- **Check:** is it in the corpus? Was it chunked? Is the chunk embedded with the current model? Is the index built and queried with the same distance metric? Does a filter exclude it?
- **Common causes:** ingestion gap, deletion, embedding model mismatch, filter on an unset metadata field, chunk too large and truncated, language mismatch.
- **Fix:** resolve the earliest failure; do not lower the threshold blindly.

### Returned but ranked below the cut

- **Check:** candidate `k`, reranker presence, hybrid weights, duplicate chunks crowding the list.
- **Fix:** widen candidates, deduplicate, add or tune reranking, adjust fusion on judged data.

### Scores look wrong across rows

- **Check:** mixed embedding models or dimensions, inconsistent normalization, different distance operators, stale rows.
- **Fix:** rebuild into a versioned index and reject rows whose model ID differs.

### Filtered search returns too few results

- **Check:** post-filtering after ANN, over-selective filter, index not supporting the filter.
- **Fix:** pre-filter or filtered ANN, widen `k`, or split indexes by tenant.

### Cross-tenant result

- **Check:** filter applied in application code after retrieval, cache keyed without tenant, shared index with a missing predicate.
- **Fix:** enforce in the query, add an assertion test, purge caches, and treat any exposure as an incident.

### Deleted or outdated content appears

- **Check:** delete propagation, upsert by source ID, duplicate documents from different versions, index cutover.
- **Fix:** tombstone deletes, prefer the newest version, rebuild if needed.

### Answers ignore the retrieved context

- **Check:** context position, token budget, conflicting chunks, instruction strength, truncation.
- **Fix:** reorder, trim, deduplicate, and explicitly instruct the model to use the provided context. This is assembly, not retrieval.

### Latency regression

- **Check:** candidate count, reranker, filter selectivity, index type and parameters, cold cache.
- **Fix:** bound `k`, batch rerank, cache, tune index parameters against a recall target.

### Cost regression

- **Check:** re-embedding unchanged content, oversized chunks, over-fetching, reranking everything.
- **Fix:** content hashing, chunk-size review, narrower rerank set, caching.

### Non-reproducible results

- **Check:** unstable tie-breaking, approximate index with different parameters, changing corpus, non-deterministic reranker.
- **Fix:** deterministic ordering, recorded parameters, corpus snapshot for evaluation.

### Poisoned or malicious content

- **Check:** instruction-like text in retrieved chunks, metadata, or tool output; unexpected tool calls after retrieval.
- **Fix:** quarantine the source, restrict ingestion, label trust, and hand the boundary to `ai-applications-safety`.

## Rollback

Keep the previous index and index configuration until the new one passes the evaluated baseline. Rollback is a pointer change, not a rebuild. Record the embedding model, dimension, chunker version, and index parameters so the old state is reproducible.

## Reporting

State the symptom, the stage you inspected, the evidence (IDs, scores, query plan, counts), the fix, and the re-measured result. If the store version or embedding model could not be determined, stop and report that instead of guessing.
