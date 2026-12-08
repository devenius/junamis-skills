# Evaluation source register

## When to load this reference

Load when a claim depends on a tool version or date, when recording what was
actually checked, or when re-verifying before a review.

## Register

| Source | Version or date | Claim it supports | Accessed |
|---|---|---|---|
| npm registry, `promptfoo` latest — <https://registry.npmjs.org/promptfoo/latest> | 0.127.0 | Node eval harness package and current version | 2026-12-08 |
| npm registry, `braintrust` latest — <https://registry.npmjs.org/braintrust/latest> | 4.0.0 | Eval/experiment platform SDK | 2026-12-08 |
| npm registry, `langsmith` latest — <https://registry.npmjs.org/langsmith/latest> | 0.14.6 | Tracing/eval SDK | 2026-12-08 |
| npm registry, `autoevals` latest — <https://registry.npmjs.org/autoevals/latest> | 0.6.1 | Scorer library | 2026-12-08 |
| PyPI JSON API, `ragas` — <https://pypi.org/pypi/ragas/json> | 0.4.4 | RAG evaluation library | 2026-12-08 |
| PyPI JSON API, `deepeval` — <https://pypi.org/pypi/deepeval/json> | 4.3.7 | LLM evaluation framework | 2026-12-08 |
| MCP specification, revision 2026-07-28 — <https://modelcontextprotocol.io/specification/latest> | 2026-07-28 | Protocol context for evaluated model features | 2026-12-08 |

## Version notes

- **Tooling is volatile.** These are registry snapshots on 2026-12-08. Pin and
  record the version the project uses; a tutorial may describe another one.
- **Metric names are not standardized across tools.** "Faithfulness" or
  "answer relevance" can mean different formulas in different libraries. Define
  the metric you use and check the library's implementation.
- **No benchmark numbers are cited.** This skill gives methods and definitions,
  not scores; do not attribute a score to a source in this register.
- **Not opened for this review:** academic papers or vendor blog posts about
  evaluation methods. Method claims here are engineering practice, not citations
  of a specific study.

## Re-verification checklist

- [ ] The harness version matches the project's lockfile.
- [ ] The metric definition matches the library version in use.
- [ ] The dataset hash and baseline are current.
- [ ] The access date is current.
- [ ] No benchmark number is quoted without a source and date.

## Sources

- npm registry package metadata (promptfoo, braintrust, langsmith, autoevals) —
  <https://registry.npmjs.org/>. Accessed 2026-12-08.
- PyPI package metadata (ragas, deepeval) — <https://pypi.org/>. Accessed 2026-12-08.
- Model Context Protocol specification, revision 2026-07-28 —
  <https://modelcontextprotocol.io/specification/latest>. Accessed 2026-12-08.
