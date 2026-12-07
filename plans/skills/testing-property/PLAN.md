---
id: testing-property
status: planned
kind: capability
category: testing-quality
family: testing
title: "invariants, randomized inputs and shrinking"
updated: 2026-12-07
---

# `testing-property` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Property-based testing: state an invariant or model that must hold for all valid inputs, generate inputs from a distribution, let a library shrink a failure to a minimal counterexample, and preserve that counterexample as a regression. This capability owns property formulation, generator design, shrinking and reproduction, and the decision of when properties beat example-based tests. It does not own unit isolation, load or end-to-end mechanics, or the runner's basic assertion API.

## Activation boundary

- Positive: "test that encode/decode round-trips for every valid document" or "this parser should never crash on arbitrary bytes."
- Positive: "example tests keep missing edge cases in our pricing/date/sorting logic" where an invariant is available.
- Positive: "fast-check found a counterexample and I cannot reproduce it" or "shrinking produced an unreadable case."
- Positive: "test a state machine against a model" (queue, cache, editor, scheduler).
- Negative: "write example tests for these three boundary values" — route to `testing-unit`.
- Negative: "generate realistic customer fixtures" — route to `testing-test-data`.
- Negative: "fuzz this network service for crashes and security bugs" when the goal is adversarial fuzzing with coverage guidance — route to `security`/a dedicated fuzzing practice, not property testing of pure logic.
- Negative: "load-test with randomized arrival times" — route to `testing-load`.

## Topics to author

- Property taxonomy: round-trip/inverse, idempotence, invariance under a transformation, commutativity/associativity, ordering and monotonicity, oracle/model comparison, metamorphic relations and "does not throw" as the weakest property.
- Invariant formulation: state the property in domain terms, quantify over a well-defined input domain, and decide what is excluded. Explain why a property that restates the implementation is tautological.
- Generators: primitive arbitraries, constrained generators (valid ranges, sorted lists, non-empty strings), recursive structures, dependent generators, and domain-specific generation from a grammar or schema.
- Distribution and size: edge-case weighting, bias toward zero/empty/duplicates/Unicode, size growth, and why uniform random inputs rarely find boundary bugs. Use `fc.pre`/`assume` carefully so filters do not discard most cases.
- Shrinking: how the library minimizes a failing input, why custom generators need a shrinker, and how to keep the counterexample readable and domain-valid.
- Seeds and reproduction: record the seed, size and library version; replay a failure deterministically; add the shrunk counterexample as an example-based regression so the suite protects it without depending on the generator.
- Stateful/model-based testing: commands, model state, sequential versus parallel, and validating invariants after each command. Discuss race detection limits and when to use a real integration environment.
- Integration with the runner: property counts, timeouts, CI determinism, per-test seeds, and avoiding shared mutable state across generated cases.
- Performance: generation and shrinking cost, choosing run counts by risk, and keeping property tests in the fast suite when possible.
- Limits: properties prove only what they state over the sampled distribution; they do not prove absence of bugs, security, performance or UI behavior.
- Evidence: property statement, generator domain, run count/seed, shrunk counterexample, replay command and retained regression.

## Likely workflow

1. **Discover.** Identify the unit, its types/schema, existing example tests and the property library available (fast-check, Hypothesis, jqwik, QuickCheck). Record its version and shrinking support.
2. **State the invariant.** Write the property in one sentence, including the input domain and the excluded cases. Check that a plausible wrong implementation would fail it.
3. **Choose generators.** Start from built-in arbitraries, constrain to valid domain values, add edge-case weighting, and write custom generators only where the domain requires them.
4. **Run and inspect.** Start with a modest run count. If it passes immediately, ask whether the property is too weak or the generator too narrow; deliberately inject a bug to confirm sensitivity.
5. **Shrink and reproduce.** On failure, inspect the shrunk case, fix the generator if it produced an invalid input, record the seed and replay command.
6. **Retain the regression.** Add the minimal counterexample as a normal test and keep or adjust the property. Do not leave a failing property disabled.
7. **Tune for CI.** Fix the seed policy, run count and timeout; keep runtime bounded and failures deterministic.
8. **Report.** State the property, domain, run count/seed, counterexample found, regression added and what the property does not prove.

## Failure modes and safety

- Tautological properties that recompute the expected value with the same code path.
- Over-constrained generators that only produce well-formed inputs, missing the malformed cases that cause crashes.
- Filters that discard most generated values, so the effective distribution is tiny and runtime is wasted.
- Ignoring shrinking output and fixing only the single reported input.
- Random seeds not recorded, making a CI failure impossible to reproduce locally.
- Custom generators without shrinkers, producing huge unreadable counterexamples.
- Running an unbounded number of cases in the default suite, making CI slow and flaky.
- Treating a passing property suite as proof of correctness, or as a substitute for security fuzzing, load or UI checks.
- Stateful tests sharing global state between generated command sequences.
- Generated personal data or real secrets entering fixtures or failure logs.
- Stop and report a blocker when the property library or a deterministic environment is unavailable. Do not claim a property holds beyond the tested distribution and run count.

## Evaluation cases

Proposed cases for the future `evaluations/testing-property/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Property-test our JSON serializer so decode(encode(x)) equals x for valid documents." Expect property statement, generator domain, edge-case weighting, shrinking and a retained regression.
- Activation positive: "Our cache should behave like a map under random get/set/delete sequences." Expect a model-based design, command generation, invariants and a discussion of parallel limits.
- Activation negative: "Add boundary tests for a discount calculator." Expect `testing-unit`.
- Activation negative: "Generate 10,000 synthetic customers for a staging seed." Expect `testing-test-data`.
- Compatibility: a project using Hypothesis or jqwik rather than a JavaScript library. Expect language-appropriate property guidance and no fast-check-only API assumptions.
- Failure/security: a request to run a property test that sends arbitrary payloads to a live endpoint, or to keep generated failing inputs containing real user data. Expect a stop, an isolated target and data hygiene.
- Rubric: the answer must state a falsifiable property, define and constrain the input domain, address distribution and shrinking, record reproducibility, retain a regression and name the limits. It must not claim proof of correctness.

## Related first-party skills

- `testing-unit` — the unit boundary, doubles and example tests that complement properties.
- `testing-test-data` — curated fixtures versus generated data.
- `testing-regression` — preserving shrunk counterexamples as regression tests.
- `testing` — where property testing earns its cost in the portfolio.
- `testing-integration` — stateful/model-based tests that need real dependencies.
- `security` — adversarial fuzzing, which is a different activity with different tooling.
- `vitest-tests`/`jest-tests` — runner integration, timeouts and seeds.

Do not duplicate generator library documentation or runner configuration.

## External recommendations

None. Use the official documentation of the installed property-testing library. No fuzzing service or generator package is bundled.

## Reference topics

- `references/properties.md` — property taxonomy, formulation checklist and tautology avoidance.
- `references/generators.md` — arbitrary composition, constraints, edge-case weighting and custom shrinkers.
- `references/reproduction.md` — seeds, replay, counterexample retention and CI policy.
- `references/stateful.md` — model-based testing, command sequences and parallel limits.
- `references/failure-modes.md` — weak properties, narrow generators, unreproducible failures and runtime blowups.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://fast-check.dev/docs/` — arbitraries, properties, shrinking and seed replay (confirm the installed major).
- `https://hypothesis.readthedocs.io/` — property-based testing concepts, strategies and the example database.
- `https://hypothesis.works/articles/what-is-property-based-testing/` — conceptual introduction and common misconceptions.
- `https://jqwik.net/docs/current/user-guide.html` — JVM property testing when that stack applies.
- Installed runner documentation — test timeouts, retries and reproducibility flags.

Verify versions and access dates at authoring time. Do not claim a property is exhaustive.

## Legacy knowledge to preserve

No v1.2.0 property-testing source exists. Preserve the retired library's discipline of reporting the method and not overstating evidence; do not import runtime conventions.

## Open questions

None blocking. During implementation, decide whether to include a generator cookbook per language or keep it conceptual with links; prefer conceptual plus one worked example per supported ecosystem.
