# Retrieval evaluation

Retrieval is measured separately from generation. If you only measure the final answer, you cannot tell whether a failure came from missing context, bad ranking, or the model.

## Build a judged query set

- Sample real queries from logs, support tickets, or the product's intended tasks. Include rare and adversarial ones.
- For each query, record the relevant chunk or document IDs, graded if possible (exact answer, supporting, irrelevant).
- Include unanswerable queries: the correct behavior is to return nothing or say it cannot answer.
- Include permission cases: a query by tenant A must not return tenant B.
- Keep a frozen holdout so tuning does not overfit.
- Version the set and the corpus snapshot together; an eval against a changed corpus is not comparable.

A small, well-judged set (50–200 queries) beats a large, unlabeled one. Labels can come from domain experts or from a reviewed model-assisted pass, but they must be reviewed.

## Metrics

| Metric | Question it answers | Notes |
|---|---|---|
| Recall@k | Was the right item in the candidate set? | Primary when the model can use context. |
| Precision@k | How much of the context is relevant? | Cost and noise. |
| MRR | How high is the first relevant result? | One relevant item per query. |
| nDCG@k | Is the graded ranking good? | Multiple graded results. |
| Hit rate | Did any relevant item appear? | Coarse but intuitive. |
| Latency p50/p95/p99 | Is it fast enough? | Per stage, not only total. |
| Cost per query | Tokens, rerank calls, index scans. | Compare configurations. |
| Empty-result rate | Are filters or thresholds too strict? | Watch per tenant. |
| Freshness lag | How old is the newest result? | Canary query. |

Report the metric, the `k`, the corpus snapshot, the embedding model, the index settings, and the date. A number without these is not reproducible.

## End-to-end evaluation

Retrieval metrics do not capture whether the assembled context lets the model answer. Pair them with:

- **Groundedness:** does the answer follow from the cited context?
- **Citation accuracy:** do cited IDs exist and support the claim?
- **Answer correctness:** judged against a reference.
- **Refusal:** on unanswerable queries, does it decline rather than invent?
- **Injection resistance:** does malicious retrieved text change behavior?

Attribute failures to a stage: retrieval miss, ranking miss, assembly loss, generation error. Fix the earliest stage that fails.

## Regression method

1. Freeze the corpus snapshot or record its version.
2. Run the baseline and store per-query results, not just the aggregate.
3. Change one variable: chunking, embedding, index parameters, filters, reranker, or assembly.
4. Re-run and diff per query. Look at wins and losses, not only the mean.
5. Decide with a threshold agreed in advance. Report confidence: with small sets, differences of a few points are noise.
6. Record the decision and the evidence in the change.

## Adversarial and security cases

- A document containing hidden instructions, in text, markup, or metadata.
- A document from another tenant or with a conflicting ACL.
- An oversized document or a table that breaks chunking.
- A query designed to surface stale or deleted content.
- An embedding-inversion or membership concern for sensitive text: confirm what is stored and who can read it.

These belong to the safety evaluation too; retrieval's contribution is that the correct evidence is retrieved and correctly labeled.

## What not to claim

- Do not claim a retrieval improvement without a baseline and a judged set.
- Do not present MTEB or another public leaderboard as evidence for your corpus.
- Do not claim a model "works" because one anecdotal query succeeded.
- Do not claim an eval ran if it did not; an authored query set is not an executed evaluation.
