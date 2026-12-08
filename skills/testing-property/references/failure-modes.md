# Property-testing failure modes

## When to load this reference

Load when a property suite is slow, flaky, suspiciously green, or producing failures nobody can reproduce. Use it to classify the problem as a property defect, a generator defect, an environment defect or a real product defect before changing the code.

## Triage sequence

1. **Read the property as a sentence.** Can you state the domain, exclusions and claim? If not, the property is under-specified.
2. **Check sensitivity.** Break the implementation deliberately and re-run. A property that still passes is weak or tautological.
3. **Inspect the distribution.** Sample or classify the generator. A narrow generator can make a strong property look green.
4. **Replay the seed and path.** If the failure does not replay, the environment, library version or generator changed.
5. **Read the shrunk input.** Is it valid? Is it minimal? Does it point at a boundary?
6. **Classify before editing.** Changing the assertion to match the failure often hides a real defect.

## Diagnosis table

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Property passes for a broken implementation | Tautology, weak oracle or narrow generator | Inject a known bug; inspect samples | Strengthen the claim or widen the domain |
| Property fails for an impossible input | Over-broad generator or missing precondition | Read the shrunk value against the contract | Constrain the generator or state the exclusion |
| "Too many discarded runs" | Filter rejects most values | Measure accepted versus rejected | Constrain at construction; remove the filter |
| CI failure cannot be replayed | Seed/path not recorded, different library version | Compare failure output and lockfile | Record seed, path, version; replay the exact revision |
| Counterexample is enormous | Custom generator without shrinker | Check the arbitrary's shrink path | Compose built-ins or implement a shrinker |
| Shrunk value violates the domain | Precondition not enforced during shrinking | Validate the shrunk value | Fix the generator/precondition and re-shrink |
| Suite takes minutes per file | Unbounded runs, sizes or shrinking | Measure per-property time | Bound runs, lengths, depth and total time |
| Passes locally, fails in CI | Time, locale, randomness, order or dependency drift | Compare environment and run isolated | Freeze/control the seam; isolate shared state |
| One generated case changes the next | Shared mutable state or global clock | Shuffle or isolate cases | Reset per case; inject clock and ID |
| Parallel stateful run flakes | Real timing or uncontrolled I/O | Check whether the scheduler is used | Use deterministic scheduling or a real integration test |
| Real data appears in failure logs | Generated values include PII or secrets | Inspect fixtures and reporters | Use synthetic data; redact output |

## Weak properties

A property can be true and still useless. Watch for:

- **Identity or constant behavior.** `normalize(x)` returns `x`, or `f(x)` ignores `x`; every claim passes.
- **Same-path oracle.** The expected value is computed by the code under test.
- **Vacuous domain.** The generator emits one value, so "for all" means "for this one".
- **Precondition that accepts everything.** The exclusion is decorative.
- **Claim that restates the implementation.** The property is a change detector, not a correctness test.
- **Only the happy path.** No invalid input, empty value, duplicate, zero or maximum size.
- **"Does not throw" as the only claim.** It is a smoke property, not evidence of correct output.

Recovery: write the claim in domain language, choose an independent oracle, add a named edge case, and prove the property fails for a deliberately wrong implementation.

## Narrow or invalid generators

- A generator constrained to well-formed input cannot find malformed-input crashes. Add a separate invalid-input property if the contract requires rejection or graceful failure.
- A string generator cannot represent arbitrary bytes. A parser that receives bytes needs a byte/uint8 generator, including invalid UTF-8 sequences.
- A sorted-list generator cannot test sorting. Generate an unsorted list and assert the result is ordered and preserves the multiset.
- A uniform integer generator rarely hits `0`, bounds or negatives. Weight the edges explicitly.
- A filter that discards most values makes the effective sample tiny and the runtime misleading. Constrain the generator instead.
- A recursive generator without depth bounds eventually produces enormous values and slow shrinking. Bound depth and size.

## Shrinking and readability

- A shrunk failure should be small enough to paste into an issue and reason about. If it is not, the generator is too opaque.
- Shrinking is not guaranteed minimal. Do not claim "the smallest possible input"; say "the smallest input the shrinker found".
- A shrink that violates the domain indicates a generator bug. Fix the generator before fixing the product.
- Keep a domain `toString`/formatter for complex values so the report names fields instead of printing an object graph.
- Do not disable shrinking to get a green run. The next seed may fail with a larger case.

## Runtime and CI blowups

| Cause | Effect | Control |
|---|---|---|
| High `numRuns` on every property | Slow pull-request feedback | Risk-based counts; heavy runs on a schedule |
| Unbounded array/string sizes | Generation and shrink cost grows | Set maximum lengths and depths |
| Expensive predicate | Each run dominates | Move I/O out; test pure logic |
| Shrinker explores a huge space | Timeout after failure | Bound shrink time or simplify the generator |
| Retries on failure | First seed lost; flake hidden | Capture first failure before retry |
| Parallel workers sharing state | Order-dependent failures | Isolate state and seeds per worker |

A property suite that is too slow to run will be skipped, retried or quarantined, and then it protects nothing.

## False confidence and reporting

- A passing property proves only that the sampled inputs satisfied the stated claim. It does not prove absence of bugs, security, performance or UI correctness.
- More runs widen the sample; they do not make it exhaustive.
- A property over a mock proves the mock's behavior, not the provider's or the database's.
- A green stateful run does not prove concurrency safety.
- Report the library version, run count, seed/path, counterexample, retained regression and residual risk.
- If the library, a deterministic environment or a replay path is unavailable, report `blocked`; do not claim the property holds.

## Recovery checklist

- [ ] The property has a domain, exclusion and falsifiable claim.
- [ ] A deliberately broken implementation fails the property.
- [ ] The generator produces the claimed edge cases and rejects few values.
- [ ] The shrunk counterexample is domain-valid and readable.
- [ ] Seed, path, replay token and library version are recorded.
- [ ] The exact case is retained as an example regression.
- [ ] Runtime, run count and timeout fit the CI budget.
- [ ] The report states what was sampled and what was not proven.

## Sources

- fast-check, *Properties* (4.x snapshot; `fc.pre` and filtering performance; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/properties/
- fast-check, *Arbitraries* (4.x snapshot; generator and shrinker; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/arbitraries/
- fast-check, *Runners* (4.x snapshot; `RunDetails` and skips; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/runners/
- fast-check, *Parameters* (4.x snapshot; run count, seed, path, time limits; checked 2026-12-07): https://v4.fast-check.dev/docs/api/interfaces/Parameters/
- Hypothesis, *Flaky failures* (checked 2026-12-07): https://hypothesis.readthedocs.io/en/latest/tutorial/flaky.html
