# Evaluating search relevance

Load when building a judgment set, choosing a metric, or designing an experiment.

## Judgment sets

A judgment set is a versioned list of queries with graded labels for the results.

1. **Sample queries.** Stratify by frequency, business value and query class. Include head, torso and tail; include known failures. A random sample under-represents rare but important queries.
2. **Define the rubric.** For example 0 = irrelevant, 1 = useful, 2 = ideal. Write examples for each grade; different labelers must agree.
3. **Label the top k results** per query (k = 5 or 10 is typical). Label from the rendered result (title, snippet), not from internal IDs alone.
4. **Record provenance**: labeler, date, rubric version, engine version. A metric computed on an unversioned set is not reproducible.
5. **Hold out.** Tune on one portion and report on another. Re-label periodically as the corpus drifts.

Small sets are noisy. Report the number of queries and a confidence interval; do not compare a 0.01 difference on 30 queries as if it were real.

## Offline metrics

| Metric | What it rewards | Use when |
|---|---|---|
| Precision@k | Purity of the top k | Users scan only the first page |
| Recall@k | Getting the relevant set into the top k | Missing results is the complaint |
| MRR | Position of the first relevant result | Navigational/known-item queries |
| NDCG@k | Graded relevance with position discount | Mixed-quality results, multiple relevant items |
| MAP | Precision across all relevant items | Research-style comparison |
| Zero-result rate | Queries that return nothing | Recall/robustness dashboard |
| Exact-match top-1 | Identifier and exact-title correctness | Guardrail, not an optimization target |

Choose one primary metric per query class and keep guardrails separate. A single aggregate NDCG can improve while navigational accuracy drops.

## Online metrics

- **CTR / click position**: biased by presentation and position; interpret with a click model or compare between arms, never across arms with different layouts.
- **Zero-result and reformulation rate**: strong signals of failure.
- **Conversion / task success**: the business outcome, slow and noisy.
- **Latency and timeout**: a relevance change that times out is a regression.
- **Guardrails**: safety/availability results, revenue, complaint rate, p95 latency.

## Experimentation

1. State the hypothesis and the expected effect size.
2. Compute the minimum detectable effect from traffic and variance; if the test cannot detect the effect, do not run it as a tie-breaker.
3. Randomize by user or session, not by query, to avoid mixing.
4. Define guardrails and a stop rule before launch.
5. Run long enough to cover weekly cycles.
6. Report the delta with uncertainty, and the decision (ship / iterate / roll back).

**Interleaving** can compare two rankers on the same queries with less traffic, but needs a proper team-draft or balanced design. Treat it as an advanced method, not a shortcut.

## Offline-to-online gap

Offline metrics rank candidates; they do not predict the magnitude of an online effect. Common causes of a gap: the judgment set does not represent real queries, labels ignore the rendered snippet, position bias, or the online population differs from the sampled queries. When offline and online disagree, trust the online experiment for the ship decision and investigate the set.

## Reproducibility checklist

- Query list, labels and rubric are stored and versioned.
- The engine, index and query configuration used for the run are recorded.
- The metric implementation and k are stated.
- The evaluation runs against a fixed index snapshot, not a moving production index.
- Results include the number of queries, the score, and an uncertainty estimate.

Without these, "we improved relevance" is an anecdote.
