---
name: testing-property
description: "Design property-based tests that generate valid inputs, shrink failures to a minimal counterexample, replay the seed and retain a regression. Use when an invariant, round-trip, parser, encoder, pricing rule, ordering guarantee or state machine needs broader coverage than examples provide, or when a generated failure cannot be reproduced. Does not own unit isolation, realistic fixtures, load or adversarial security fuzzing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: testing
  category: testing-quality
  kind: capability
---

# Property-based testing

A property test states something that must hold for every valid input, generates inputs from a described domain, and lets the library shrink a failure to the smallest input that still violates the property. The value is not "more random tests"; it is a falsifiable claim with a reproducible counterexample and a retained regression.

## Purpose and activation

Activate when the task is to:

- test a round-trip or inverse such as `decode(encode(x)) === x`, a parser, serializer, normalizer or codec;
- test an invariant that examples keep missing: ordering, idempotence, commutativity, monotonicity, conservation, bounds or "never throws";
- test a state machine against a simplified model: queue, cache, editor history, scheduler, cart or workflow;
- reproduce a generated failure from a seed, shrink an unreadable counterexample, or add a property-based regression;
- decide whether an invariant is worth the runtime of a generated suite.

Outcome: a falsifiable property, a generator domain with edge-case coverage, bounded run settings, a recorded seed and replay path, the shrunk counterexample retained as an example test, and an explicit statement of what was sampled and what was not proven.

## When not to use

- The task is a handful of known boundary values: use `testing-unit`; example tests are cheaper and clearer.
- The task is realistic customer or seed data: use `testing-test-data`; generated values are not fixtures.
- The goal is adversarial fuzzing of a service, parser attack surface or security boundary: use `security` and a dedicated fuzzing practice; property testing of pure logic is a different activity.
- The task is randomized arrival rates or capacity: use `testing-load`.
- The property is about browser layout, visual appearance or keyboard behavior: use `testing-visual` or `testing-end-to-end`.
- The library runtime, seed control or a deterministic environment is unavailable: report the gap; do not present a sample as proof.

## Project discovery

Record before writing a property:

1. **Library and version.** Installed property library and major version (`fast-check`, Hypothesis, jqwik, QuickCheck or a framework integration). Read the manifest and lockfile; APIs, defaults and replay formats differ by major.
2. **Runner.** Test runner, command, timeout, retry policy and how the property library integrates with it. Property runs count as one test in most runners.
3. **Input model.** Types, schema, parser grammar, validation rules and the domain of valid values. Identify what is excluded and why.
4. **Existing oracle.** Example tests, reference implementation, model or specification that can judge an output without duplicating the code under test.
5. **Failure history.** Known edge cases, past incidents, Unicode, empty inputs, zero, negatives, duplicates and ordering assumptions.
6. **Budget and acceptance.** Runtime budget for the fast suite, required run count, seed policy, and who reviews a retained counterexample.

Check that the property library actually shrinks the generated shape. A custom generator that produces an opaque blob but cannot shrink it turns every failure into an unreadable dump.

## Workflow

1. **State the invariant in domain terms.** Write one sentence: "for every valid document, `decode(encode(doc))` equals `doc`" or "for every command sequence allowed by the model, the cache size never exceeds its limit". Name the input domain and excluded cases.
2. **Check sensitivity.** Ask what plausible wrong implementation would fail the property. If none comes to mind, the property is probably tautological or too weak. Inject a deliberate bug and confirm the property fails before trusting it.
3. **Choose the oracle.** Prefer a simple independent model, a specification or a structural invariant. Do not recompute the expected value with the same function; that tests the code against itself.
4. **Build constrained generators.** Start from built-in arbitraries, constrain to the valid domain with length, range, uniqueness and required keys, then add edge-case weighting for empty, zero, negative, duplicate, Unicode and maximum-size values.
5. **Control filtering.** Use generator constraints before `filter`/`fc.pre`/assumptions. If most generated values are discarded, the effective sample is tiny and the runtime is wasted; redesign the generator.
6. **Run a modest sample first.** Use a small run count while developing. Inspect `sample`/`statistics` output to see the actual distribution, not the distribution you intended.
7. **Shrink and reproduce.** On failure, read the shrunk input, confirm it is still domain-valid, record the seed, size and path or replay token, and capture the exact replay command and library version.
8. **Retain the regression.** Add the shrunk counterexample as a normal example test so the suite protects it without depending on the generator. Keep or adjust the property; never leave a failing property disabled.
9. **Tune the gate.** Fix the seed policy, run count and timeout for CI. Keep generated tests in the fast suite only when their cost is bounded; move expensive stateful or parallel runs to a scheduled job.
10. **Report.** State the property, domain, generator, run count and seed, the counterexample found, the regression added, and what the property does not prove.

### Property selection

| Property shape | Example claim | Watch out for |
|---|---|---|
| Round-trip / inverse | `decode(encode(x))` equals `x` | The encoder and decoder can share the same wrong assumption |
| Idempotence | `normalize(normalize(x))` equals `normalize(x)` | Trivial if `normalize` returns its input |
| Invariance | Sorting preserves the multiset of elements | Forgetting duplicates or stability |
| Commutativity / associativity | `merge(a, b)` equals `merge(b, a)` | Only valid for the stated domain |
| Ordering / monotonicity | Output is non-decreasing | A generator that only produces sorted input |
| Oracle / model | Real cache matches a map model | The model slowly becomes a copy of the implementation |
| Metamorphic | Scaling input scales output predictably | Choosing a relation the code does not claim |
| "Does not throw" | Parser never crashes on arbitrary bytes | The weakest property; says nothing about correctness |

### Generators, distribution and shrinking

- Constrain at construction: integer ranges, string length and unit, array bounds, record required keys, unique arrays and recursive depth limits. `filter` is a last resort, not the primary constraint.
- Weight the edges explicitly with `oneof`, `constantFrom` or a union of empty, small, large, duplicate and Unicode cases. Uniform random values rarely reach the boundary that breaks the code.
- Grow size deliberately. Large recursive structures and long arrays make generation and shrinking slow; bound depth and length to what the contract can actually receive.
- Keep generators domain-valid. An "arbitrary bytes" parser property needs a byte generator, not a string generator that silently skips invalid encodings.
- Custom generators must shrink. Compose built-ins with `map`/`chain` where possible; when you write a custom arbitrary, provide a shrinker that moves toward empty, zero, shorter and simpler values.
- Keep the property pure. Do not mutate generated inputs; clone before the code under test changes them, or the shrinker and the failure report will lie.
- Record the seed, path and library version. A failure without a replay command is an anecdote, not a regression.

### Stateful and model-based testing

- Define commands with `check(model)`, `run(model, real)` and a readable `toString()`. The model stores only the state needed to decide the next command and judge the result.
- Generate command sequences with the library's command arbitrary so it can shrink the sequence, not just each argument.
- Assert the model invariant after every command, not only at the end. A failure three commands later is harder to attribute.
- Choose sequential first. Add parallel or scheduled runs only when the code claims concurrency safety and the library supports deterministic scheduling.
- Keep the model simpler than the system. If the model reimplements the system, the test compares the code to itself.
- Use the real integration environment for races, I/O and timing; a generated command sequence over a mock cannot prove database or network concurrency behavior.

### Runtime and CI policy

- Start with a low run count for development and a higher, risk-based count in CI. More runs widen the sample; they do not turn a sample into proof.
- Set a per-property timeout and a global suite budget. A runaway shrinker is worse than a failed test because it blocks feedback.
- Separate seeds per test or worker to avoid hidden shared state. Do not share a mutable model, database or global clock across generated cases.
- On failure, keep the failing seed and path in the report. On success, do not pin a seed unless reproducibility of the sample itself is required.

## Correctness, security, performance and operations

**Correctness.** A property is only as good as its oracle and domain. Verify that it fails for a deliberately broken implementation, that it passes for a correct one, and that the generator produces the edge cases you claim. Shrinking must preserve domain validity; a shrunk input that violates the precondition is a generator bug.

**Security.** Never send generated payloads to production, shared staging or a live third party. Keep property tests on pure logic or an isolated target with synthetic data. Generated values can contain personal data patterns; do not log raw customer data, tokens or secrets in a failure report. Adversarial security fuzzing needs a separate, authorized setup.

**Performance.** Generation and shrinking are part of the test cost. Measure the property's wall time, bound recursion and array size, and keep high-run stateful properties out of the fast feedback loop. A property suite that takes minutes per file will be skipped or retried into meaninglessness.

**Operations.** Make a failure actionable: print the property name, seed, path, shrunk input, library version and replay command. Report `blocked` when the installed library cannot replay a failure or the environment is nondeterministic. Quarantine only with an owner and a fix date.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Tautological property | The expected value is computed by the same code path | Use an independent model, specification or structural invariant |
| Too-weak property | Correct and broken implementations both pass | Add a stronger claim; inject a bug and confirm failure |
| Over-constrained generator | Only well-formed inputs are generated; malformed cases never appear | Add the invalid or boundary domain the code must handle |
| Filter discards most values | Warnings about skipped runs, tiny effective sample, slow generation | Constrain the generator; remove the filter or precondition |
| Unreadable counterexample | Huge nested object with no shrinker | Compose built-in arbitraries or add a shrinker toward empty/simple |
| Invalid shrunk case | Shrunk input violates the documented domain | Fix the generator or precondition; re-shrink |
| Unreproducible CI failure | Seed or path missing, library version differs | Record seed, path and version; replay with the exact command |
| Unbounded runtime | CI times out or shrinker never finishes | Bound runs, sizes, recursion and total time; move heavy runs out of the fast gate |
| Global state leaks across cases | One generated case changes the next | Reset per case or isolate the model; never share mutable singletons |
| Property treated as proof | Report claims "no bugs" after a passing sample | State the sampled domain and run count; name the residual risk |
| Generated personal data in logs | Real names, emails, tokens or customer records appear | Replace with synthetic values; redact failure output |
| Adversarial target | Property hits a live endpoint or production | Stop; require an isolated target and authorized security testing |

## Verification and completion criteria

Use the project's installed commands and record the actual output:

- Focused property run for the changed file, then the full test command and type check.
- Distribution inspection with the library's `sample`/`statistics` or equivalent, where available.
- A deliberate bug injection that makes the property fail, followed by a restore and a green run.
- Replay of the recorded seed/path, if a counterexample was found.
- Retained example test that fails before the fix and passes after it.
- Runtime measurement for the new property, compared with the suite budget.

Complete when:

- the property is stated in domain terms and a plausible wrong implementation would fail it;
- the generator covers the valid domain and its named edge cases without excessive filtering;
- generated inputs remain valid after shrinking, and a custom generator has a shrinker or a documented reason it cannot shrink;
- seed, path and library version are recorded, and a replay command exists;
- the shrunk counterexample is retained as an example regression;
- runtime, run count and timeout fit the stated CI budget;
- the report names what the property does not prove: sampled distribution, run count, security, performance and UI behavior.

## Related first-party skills

Load only what the task needs.

- `testing` — where generated tests earn their cost in the portfolio and how they fit the risk matrix.
- `testing-unit` — seams, doubles and the example tests that complement properties.
- `testing-test-data` — curated, privacy-safe fixtures versus generated values.
- `testing-regression` — preserving the shrunk counterexample and selecting the gate.
- `testing-integration` — stateful tests that need a real database, queue or transport.
- `testing-contract` — schema and compatibility properties against a published contract.
- `security` — adversarial fuzzing and authorized security testing, which is not this capability.
- `software-engineering` — evidence, risk and reporting discipline when the property is part of a larger change.

Runner-specific seeds, timeouts and configuration belong to the runner's own documentation and `vitest-setup`/`jest-setup` (planned) when available; this skill does not re-teach those APIs.

## External recommendations

None. Use the official documentation of the installed property-testing library. No fuzzing service, generator package or hosted property service is assumed, bundled or required. If the project already has an approved recommendation, treat it as optional and keep this skill's property, shrinking and evidence rules as the fallback.

## Sources

- fast-check, *Arbitraries* (4.x snapshot; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/arbitraries/
- fast-check, *Properties* (4.x snapshot; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/properties/
- fast-check, *Runners* (4.x snapshot; `assert`, `check`, `sample`, `statistics`; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/runners/
- fast-check, *Model based testing* (4.x snapshot; commands, `modelRun`, replay path; checked 2026-12-07): https://v4.fast-check.dev/docs/advanced/model-based-testing/
- fast-check, *Race conditions* (4.x snapshot; `scheduler`, `scheduledModelRun`; checked 2026-12-07): https://v4.fast-check.dev/docs/advanced/race-conditions/
- fast-check, *Parameters* (4.x snapshot; `numRuns` default 100, `seed`, `path`, `endOnFailure`; checked 2026-12-07): https://v4.fast-check.dev/docs/api/interfaces/Parameters/
- Hypothesis, *Welcome to Hypothesis* (checked 2026-12-07): https://hypothesis.readthedocs.io/en/latest/
- Hypothesis, *What is Property Based Testing?* (David R. MacIver, 2016-05-14; checked 2026-12-07): https://hypothesis.works/articles/what-is-property-based-testing/
- jqwik, *User Guide 1.10.2* (checked 2026-12-07; note the guide's anti-AI usage clause and confirm project policy before invoking it): https://jqwik.net/docs/current/user-guide.html
- npm registry, `fast-check` latest 4.11.0 at 2026-12-07: https://registry.npmjs.org/fast-check/latest

Version-dependent note: run counts, defaults, seed/path formats, model-based runners, shrinking behavior and generator APIs change by major. Discover the installed version before copying an example. A passing property samples a distribution; it does not prove correctness or exhaustiveness.

## Reference map

| File | Load when |
|---|---|
| [Properties](references/properties.md) | Choosing or formulating an invariant, avoiding tautology and writing the property statement |
| [Generators](references/generators.md) | Building constrained arbitraries, weighting edges, composing recursive/dependent values and shrinking |
| [Reproduction](references/reproduction.md) | Recording seeds, replaying a failure, retaining the counterexample and tuning CI |
| [Stateful](references/stateful.md) | Designing commands, models, invariants and sequential versus parallel runs |
| [Failure modes](references/failure-modes.md) | Diagnosing weak properties, narrow generators, unreadable shrinks, flakes and runtime blowups |
