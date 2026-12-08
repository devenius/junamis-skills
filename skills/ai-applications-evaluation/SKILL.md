---
name: ai-applications-evaluation
description: "Use when measuring whether a model-powered feature is good and whether a change made it worse: building a golden dataset, choosing retrieval and answer metrics, using an LLM as a judge without trusting it blindly, separating offline regression checks from online experiments, setting a regression gate, or making an evaluation reproducible. Covers dataset provenance and slices, metric definitions, judge bias and calibration, significance and flake control, and recording model/prompt/dataset versions. Defers retrieval mechanics, integration plumbing and safety policy to sibling ai-applications capabilities."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ai-applications
  category: product-integrations
  kind: capability
---

# AI applications: evaluation

## Purpose and activation

Own the evidence question: is this model-powered feature good, and did the last
change make it worse? An evaluation is a measurement instrument, not a demo. It
has a defined dataset, a defined metric, a stated decision rule and a recorded
version of everything that produced the number. Without those, a score is an
anecdote with a decimal point.

Activate when the task is:

- building or curating a golden set, including labels, slices and adversarial cases;
- choosing metrics for retrieval, generation, classification or tool use;
- using a model as a judge and worrying about bias, cost or reliability;
- deciding between offline regression tests and an online experiment;
- wiring an evaluation into CI as a gate, or debating a threshold;
- explaining why a result is not reproducible or changes run to run;
- comparing two models, prompts, retrievers or configurations on equal footing.

## When not to use

- **Chunking, embeddings, indexing or reranking mechanics**: use `ai-applications-retrieval`.
- **Client, streaming, retry or structured-output plumbing**: use `ai-applications-llm-integration`.
- **Prompt-injection defense, privacy, approvals and tool trust policy**: use `ai-applications-safety`.
- **MCP tool/resource protocol details**: use `ai-applications-mcp`.
- **Generic test strategy or unit-test structure**: use `testing`.
- **Dashboards, SLOs and alerting for production**: use `observability`.
- **Statistical design of a product A/B test**: use `performance-budgets` or the analytics owner; this skill only covers model-quality signals.

## Project discovery

Record evidence before proposing a metric. An evaluation inherits every choice
below.

| Area | Evidence to collect |
|---|---|
| Task | What the feature does, who consumes the output, and what a wrong answer costs |
| Current quality signal | Existing tests, human review, thumbs, escalations, incident tickets |
| Data | Available labeled and unlabeled examples, their source, consent/license, PII, and how fresh |
| Labels | Who labeled, with what rubric, agreement between labelers, and adjudication |
| Slices | Languages, tenants, lengths, edge cases, adversarial inputs, long tail |
| Retrieval | Whether there is a corpus, an index version, and relevance judgments |
| Metrics | What is currently computed, by which tool, and whether it is comparable |
| Judge use | Any model-as-judge, its model/version, rubric, and validation against humans |
| Harness | Test runner, eval tool and version (`promptfoo`, `ragas`, `deepeval`, custom), fixtures, seeds |
| Baselines | The reference score, its commit, and the variance across reruns |
| Decision | What action the result gates: merge, canary, rollback, ship |
| Constraints | Budget, latency, rate limits, and whether the eval calls a live provider |

If labels, the harness version or the baseline is missing where the advice
depends on it, stop and report the gap.

## Workflow

1. **State the decision.** "Should this prompt change merge?" or "Is model B
   better than A for support answers?" The decision sets the dataset size,
   metric and threshold.
2. **Define the task contract.** Inputs, expected output shape, what counts as
   correct, and what counts as harm. Write the rubric before looking at results.
3. **Build the dataset.** Start from real traffic or representative synthetic
   cases; stratify by slice; include easy, typical, hard and adversarial items;
   keep a held-out set that is not iterated against.
4. **Label with a process.** Use a written rubric, at least two labelers on a
   sample, measure agreement, and adjudicate disagreements. Record provenance.
5. **Choose metrics per layer.** Retrieval, answer quality, task success and
   safety are different measurements; do not collapse them into one number.
6. **Pick the harness.** Use the project's existing tool; pin its version; store
   config, seeds and fixtures with the dataset.
7. **Establish a baseline.** Run the unchanged system several times; record mean
   and spread. A gate without a baseline is arbitrary.
8. **Set the decision rule.** Threshold, confidence, per-slice floors and what
   happens on failure (block, warn, canary).
9. **Run and compare.** Report deltas with uncertainty, not just point values;
   inspect regressions per slice, not only the aggregate.
10. **Decide offline vs online.** Use offline gates for correctness and known
    regressions; use an online experiment for user impact, latency and cost.
11. **Record and report.** Store dataset hash, model IDs, prompt hashes, code
    commit, harness version, seed and the raw outputs.

## Correctness, security and operations

- **A metric is a definition, not a truth.** State the formula and edge cases
  (empty retrieval, partial match, multiple references).
- **Aggregates hide regressions.** A flat average can mask a collapsed slice. Report per-slice and worst-slice.
- **Golden sets rot.** Models, prompts and data drift; re-sample and re-label on a schedule, and version the dataset.
- **Contamination is real.** Do not tune prompts against the held-out set; do not let the model's training data include the test items if you can avoid it.
- **Judges are instruments, not oracles.** Validate them against human labels on a sample and report agreement; see [LLM as judge](references/llm-as-judge.md).
- **Privacy.** Evaluation data is production data; minimize, redact, control access and honor retention.
- **Cost and rate limits.** A judge over thousands of cases costs money and hits limits; cache and batch deliberately.
- **Flakiness.** Model output is non-deterministic. Repeat runs, fix seeds where supported, and set thresholds from observed variance, not a hunch.
- **Version-dependent advice.** Metrics and tool APIs change; record the harness and model versions and never present one tool's metric as universal.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Metric gaming | Score rises while human review or online metrics do not | Add held-out and adversarial cases; validate against humans |
| Tiny dataset | One case flips the aggregate | Report n and confidence; grow the set before gating |
| Leakage into tuning | Held-out score tracks dev score implausibly closely | Freeze the test set; re-split by time or source |
| Judge bias | Judge prefers longer or first-listed answers | Randomize order, use pairwise, calibrate against labels |
| Unvalidated judge | No agreement number with humans | Measure agreement on a labeled sample before trusting it |
| Non-reproducible run | Same config gives different numbers | Record seeds, versions, temperature; pin dependencies |
| Slice regression | Aggregate flat but one language/tenant drops | Gate on per-slice floors and inspect worst slices |
| Threshold churn | Gate adjusted after each failure | Derive threshold from baseline variance; require review to change |
| Offline/online divergence | Offline win but online harm | Treat online as the decision for user impact; investigate the gap |
| Overfitting to judge | Judge score climbs while users complain | Combine with human spot checks and online signals |

When a run cannot be completed because the provider, dataset or harness is
unavailable, report it as blocked with the exact missing piece; never fill in a
plausible number.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and
**not run**:

```bash
# the project's harness, pinned
npx promptfoo@0.127.0 eval -c promptfooconfig.yaml   # example; use the installed version
pytest tests/evals                                    # or the project's runner
npm run validate:evaluations
```

Add task-specific evidence:

- the dataset hash and count, with slices and label provenance;
- the baseline mean and spread over repeated runs;
- a judge-vs-human agreement number on a labeled sample;
- a per-slice delta table for the change under test;
- a demonstration that the gate fails on a deliberately regressed prompt and passes on the baseline.

Complete when:

- the decision the evaluation serves is stated;
- the dataset, rubric and metric definitions are recorded and versioned;
- retrieval, answer and task metrics are not conflated;
- any judge is validated against humans with a reported agreement;
- the baseline and variance support the threshold;
- offline and online roles are distinguished;
- a run is reproducible from the recorded artifacts;
- executed checks are reported with results and unrun checks are labeled.

## Related first-party skills

Load only what the task needs; family and parent links are advisory.

- `ai-applications` — family entry for a broad feature spanning several capabilities.
- `ai-applications-retrieval` — when the metric depends on chunking, embeddings or reranking.
- `ai-applications-llm-integration` — when the harness needs the client boundary, retries or structured output.
- `ai-applications-safety` — adversarial and red-team inputs, privacy, and harm policy.
- `ai-applications-mcp` — when the system under test is an MCP tool or server.
- `testing` and `observability` for test structure and production telemetry.
- `security` and `security-secrets` for evaluation data and credentials.

## External recommendations

None. Evaluation tooling is used as a first-party dependency, not as a bundled
external skill.

## Sources

- Evaluation tooling versions read from npm and PyPI on 2026-12-08:
  `promptfoo@0.127.0` (npm), `braintrust@4.0.0`, `langsmith@0.14.6`,
  `autoevals@0.6.1`; `ragas@0.4.4`, `deepeval@4.3.7` (PyPI). These are volatile;
  pin the version the project actually uses.
- Model Context Protocol specification, revision 2026-07-28, for the current
  protocol context of model-powered features —
  <https://modelcontextprotocol.io/specification/latest>. Accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Golden sets and metrics](references/golden-sets-and-metrics.md) | Designing the dataset, slices, labels, and retrieval/answer/task metrics |
| [LLM as judge](references/llm-as-judge.md) | Using a model to score output, or auditing an existing judge |
| [Offline, online and regression gates](references/offline-online-regression.md) | Deciding what blocks a merge versus what runs in production, and setting thresholds |
| [Sources](references/sources.md) | Checking the exact tool version or date behind a claim |
