# Offline, online and regression gates

## When to load this reference

Load when deciding what runs before a merge versus in production, when setting a
threshold, or when an offline win did not reproduce online.

## The two loops

| | Offline | Online |
|---|---|---|
| Data | Fixed golden set | Real traffic |
| Speed | Fast, runs in CI | Slow, needs exposure |
| Measures | Correctness, known regressions, safety cases | User impact, latency, cost, retention, harm |
| Decision | Merge, canary, block | Ship, roll back, expand |
| Risk | Overfits to the dataset | Needs volume, guardrails, ethics review |

They answer different questions. Offline asks "did we break what we know?".
Online asks "is it better for users?". Do not use one as a substitute for the other.

## Regression gates

A gate is a decision rule over an evaluation result.

- **Baseline first.** Run the unchanged system repeatedly; record mean and
  spread. Set the threshold from that variance, not from intuition.
- **Per-slice floors.** Block if any critical slice drops beyond its floor, even
  if the aggregate improves.
- **Block versus warn.** Gate on correctness, safety and schema validity. Warn on
  soft quality metrics until they are stable enough to block.
- **Deterministic checks block unconditionally**: schema validity, unit tests,
  link and frontmatter checks, line limits.
- **Pin the harness and dataset.** A gate that moves when the tool updates is not
  a gate. Record versions and hashes.
- **Control flakiness.** Repeat runs, fix seeds, and require the change to
  exceed the noise band; quarantine flaky cases explicitly rather than retrying
  until green.
- **Fail visibly.** A skipped or errored eval must not count as a pass.
- **Review threshold changes.** Adjusting the gate after each failure is how
  gates become theater.

A useful gate reports: dataset version, harness version, model and prompt
versions, per-slice deltas, the threshold, and the pass/fail decision with the
evidence.

## Online evaluation

- **Define guardrail metrics first**: error rate, latency (p50/p95), cost per
  request, refusal rate, safety violations, escalation rate.
- **Use a proper experiment** when possible: randomization, enough power, one
  primary metric, pre-registered guardrails.
- **Canary before full rollout**: small exposure, automatic rollback on
  guardrail breach.
- **Collect qualitative signals**: thumbs, edits, escalation, regeneration,
  human review of a sample.
- **Watch for feedback loops**: users adapt to the model, and the model changes
  what data you collect next.
- **Handle privacy**: log what is necessary, redact, and respect retention.

## When offline and online disagree

Common causes:

- the golden set is not representative of live traffic;
- the metric optimizes the wrong thing (fluency instead of task success);
- latency or cost regressions that offline ignored;
- user behavior adapts (they ask differently when answers improve);
- the online segment differs from the eval slice;
- novelty or seasonal effects.

Investigate before declaring either wrong. Usually the online result decides
for user impact, and the gap becomes a dataset fix.

## Reproducibility checklist

- [ ] Code commit recorded.
- [ ] Dataset hash and version recorded.
- [ ] Model IDs and parameters recorded.
- [ ] Prompt and schema versions recorded.
- [ ] Harness and dependency versions pinned.
- [ ] Seeds set where supported; sampling temperature recorded.
- [ ] Raw outputs stored.
- [ ] Environment (provider, region, rate limits) noted.
- [ ] Rerun variance reported.

If you cannot reproduce a run, say so; do not present it as a baseline.
