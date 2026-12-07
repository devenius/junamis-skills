# Reproduction, seeds and retention

## When to load this reference

Load when a generated test fails in CI, when a local failure cannot be replayed, when deciding what to commit from a property run, or when setting seed and run-count policy for a suite. It covers the evidence trail around a property, not the property itself.

## What must be recorded

A property failure is reproducible only if the exact generation conditions are known. Record all of the following in the failure report and the change description:

| Item | Example | Why |
|---|---|---|
| Library and version | `fast-check 4.11.0` | Seeds and paths are not portable across majors |
| Property name and file | `decode(encode(x)) round-trips` in `codec.property.ts` | Locates the claim |
| Run count | `numRuns: 200` | Tells the reader how large the sample was |
| Seed | `seed: 670108017` | Reproduces the random stream |
| Path | `path: "96:5"` | Replays the exact shrink route |
| Replay token | `replayPath: "AAAAABAAE:VF"` for command sequences | Commands need the executed-command history |
| Counterexample | The shrunk input, not the original giant value | The regression to retain |
| Command | The real focused runner command | Removes ambiguity |
| Environment | Runtime, locale, timezone and relevant dependency versions | Distinguishes a property bug from environment drift |

Do not record only the seed when the library also requires a path. Do not record only the shrunk value when the failure depends on generation order or a command replay token.

## Replay protocol

1. **Reproduce on the same revision.** Check out the commit that failed, not `main` after the fix.
2. **Use the same library version.** Install from the lockfile. A different major may change the random stream, shrink order or replay format.
3. **Run the focused property with the recorded seed and path.** Use the library's documented options; do not invent a flag.
4. **Confirm the same counterexample.** If the value differs, the environment or generator changed. Record the difference before debugging the product.
5. **Re-run after the fix with the same seed and path.** The failure should disappear; a still-failing replay means the fix is incomplete or the property has another violation.
6. **Retain the minimal value as an example test.** The property protects the class; the example protects the exact regression without depending on the generator.

Example shape for fast-check (verify the installed API before copying):

```ts
// Property run: record seed and path from the failure output.
fc.assert(fc.property(documentArb, roundTrips), {
  numRuns: 200,
  seed: 670108017,
  path: "96:5",
});

// Replay only the minimal counterexample when diagnosing.
fc.assert(fc.property(documentArb, roundTrips), {
  seed: 670108017,
  path: "96:5",
  endOnFailure: true,
});
```

For command sequences, the library may also require the replay token on the command arbitrary; the failure output is the authority. For Hypothesis, replay from the example database or a temporary `@reproduce_failure` blob (version-specific), and retain the counterexample with `@example`; for jqwik, use the reported seed and the rerun support, subject to the project's policy on that library.

## Retaining the regression

| Option | When to use | Risk |
|---|---|---|
| Add the shrunk input as an example test | Always, when the value is small and domain-valid | None; this is the primary protection |
| Keep the property with the new seed | The property found a class of bug and remains cheap | Runtime and future seed variance |
| Pin the seed in CI | The sample itself must be stable | Hides new random cases; does not replace the example |
| Add a parameterized guard | The same bug class affects many inputs | Can explode into near-duplicates |
| Leave only the property | Never for a fixed defect | A future generator change can lose the exact case |

The retained example must fail on the pre-fix revision and pass on the fix. If it passes before the fix, it does not reproduce the defect.

## Seed and run-count policy

- **Development:** a small run count for fast feedback. Inspect the distribution rather than adding runs to compensate for a narrow generator.
- **CI:** a risk-based run count that fits the suite budget. High-risk pure logic can afford more runs than a broad stateful suite.
- **Reproduction:** fix the seed and path, not the run count alone.
- **Flake investigation:** record the first failing seed before any retry. A retry that hides the first failure destroys the evidence.
- **Scheduled runs:** put expensive stateful, parallel or large-input properties on a slower schedule; keep the pull-request gate bounded.

Do not use a fixed seed as a substitute for a deterministic environment. A property that depends on the wall clock, locale, network or shared database will still fail unpredictably at the same seed.

## CI diagnostic recipe

When a property fails only in CI:

1. Capture the full failure block, including seed, path, replay token, shrunk input and library version.
2. Compare the runtime, locale, timezone, dependency versions and CPU architecture with local.
3. Run the focused property with the recorded seed and path on the CI image.
4. If it does not reproduce, run the same seed with `verbose`/statistics output to see whether generation differs.
5. Check for shared mutable state, order dependence and real time or randomness in the predicate.
6. Only then change the generator or property. Do not widen the assertion until the failure disappears.

## Report template

> Property: `decode(encode(x))` equals `x` for schema-valid documents.
> Generator: schema-valid records, including empty, Unicode and maximum-length fields.
> Run: 200 runs, seed 670108017, path 96:5, fast-check 4.11.0.
> Failure: shrunk input `{ id: "", title: "é" }`; decoder returned `null` for an empty id.
> Regression: example test `decodes an empty id` fails before the fix, passes after.
> Limit: sampled 200 schema-valid documents; does not prove behavior for invalid input, performance or security.

## Sources

- fast-check, *Parameters* (4.x snapshot; `seed`, `path`, `endOnFailure`, `numRuns` default 100; checked 2026-12-07): https://v4.fast-check.dev/docs/api/interfaces/Parameters/
- fast-check, *Model based testing* (4.x snapshot; `replayPath` for commands; checked 2026-12-07): https://v4.fast-check.dev/docs/advanced/model-based-testing/
- fast-check, *Runners* (4.x snapshot; `assert` and `check` failure details; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/runners/
- Hypothesis, *Replaying failed tests* (checked 2026-12-07): https://hypothesis.readthedocs.io/en/latest/tutorial/replaying-failures.html
- jqwik, *User Guide 1.10.2* (rerunning falsified properties; checked 2026-12-07; confirm project policy and the guide's anti-AI clause): https://jqwik.net/docs/current/user-guide.html
