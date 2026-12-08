# Golden sets and metrics

## When to load this reference

Load when you are building or auditing an evaluation dataset, choosing a metric
for retrieval or generation, or deciding whether a score means anything.

## The golden set

A golden set is a versioned, labeled collection that represents the task. It is
not "all the examples we have".

Design rules:

- **Start from the decision.** A merge gate needs fewer, high-signal cases than a
  model-selection study. Size follows the variance of the metric, not a round number.
- **Sample from reality.** Prefer production or user-requested inputs over
  synthetic prompts you invented. If synthetic, derive them from real patterns.
- **Stratify.** Cover languages, tenants, input lengths, document types, edge
  cases and the long tail. Keep a slice label on every item.
- **Include the hard cases.** Empty retrieval, ambiguous questions, multi-hop,
  contradictory sources, out-of-scope questions, malformed input.
- **Include adversarial items.** Prompt injection, jailbreak attempts, PII
  requests, tool-abuse attempts. Coordinate with `ai-applications-safety`.
- **Hold out a test split.** Tune on dev, report on test. Freeze test and re-split
  by time or source when leakage is suspected.
- **Label deliberately.** Write the rubric first; label with two people on a
  sample; measure agreement; adjudicate; record who labeled what and when.
- **Record provenance.** Source, consent, license, PII handling, collection date
  and the hash of the exact dataset.
- **Version and refresh.** A dataset without a hash is not reproducible. Re-sample
  as traffic drifts.

## Retrieval metrics

Judgments say which chunks are relevant to a query. Common metrics:

| Metric | Question it answers | Caveat |
|---|---|---|
| Recall@k | Of all relevant chunks, how many are in the top k? | Needs exhaustive relevance judgments |
| Precision@k | Of the top k, how many are relevant? | Punishes returning context, not just ranking |
| MRR | How high is the first relevant result? | Only looks at the first hit |
| nDCG@k | Is the ranking good, with graded relevance? | Needs graded labels and a gain function |
| Hit rate | Did any relevant chunk appear in top k? | Coarse; hides ranking quality |

Report the corpus and index version with any retrieval number. A recall change
can come from the retriever, the chunker, the index or the judgment set.

## Answer and generation metrics

- **Exact match / normalized match**: strict; good for classification or short
  answers, harsh for paraphrase.
- **Token F1**: partial overlap; correlates weakly with usefulness.
- **Groundedness / faithfulness**: is each claim supported by the provided
  context? Usually judged, sometimes checked by citation overlap.
- **Answer relevance**: does the answer address the question?
- **Citation correctness**: do cited sources actually support the claim?
- **Task success**: did the end-to-end operation succeed (booked, resolved,
  code compiles)? This is the metric that matters most for agents.
- **Safety**: refusal correctness, harmful content rate, PII leakage.

Do not average a retrieval score with an answer score. Report the layers
separately so a regression can be attributed.

## Classification metrics

Use precision, recall, F1 and a confusion matrix per class. For imbalanced
labels, report macro and per-class values, not accuracy alone.

## Metric hygiene

- State the formula and edge-case behavior (no retrieved documents, ties,
  multiple references).
- Report n, mean and spread, not a single number.
- Compare on the same dataset version and the same harness version.
- Bootstrap confidence intervals for small sets; do not over-read a 1-point change.
- Always show per-slice results next to the aggregate.

## Anti-patterns

- A single scalar "quality score" with no definition.
- Reporting only the mean and hiding the worst slice.
- Adding cases until the number looks good.
- Mixing datasets when comparing two models.
- Reusing the test set for prompt iteration.
