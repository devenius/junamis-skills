# Generators and shrinking

## When to load this reference

Load when choosing arbitraries, constraining a domain, fixing a generator that produces invalid or unrealistic values, or making a counterexample smaller and readable. This reference assumes the property is already falsifiable and independent; see `properties.md` otherwise.

## The generator/shrinker contract

Every arbitrary has two halves: a generator that produces values and a shrinker that proposes simpler values after a failure. A built-in arbitrary inherits both. A custom generator that only produces values leaves the failure at whatever size the random run happened to find.

| Need | Preferred approach | Why |
|---|---|---|
| Atomic value | Built-in primitive with constraints | Correct shrink target is built in |
| Structured value | Record, tuple, array, set, map | Shrinks toward empty and simpler members |
| Choice among shapes | `oneof`, `constantFrom`, weighted union | Keeps each branch shrinkable |
| Dependent value | `chain`/flat-map | The second generator is chosen from the first |
| Recursive value | `letrec` or a depth-bounded union | Avoids infinite growth and huge shrinks |
| Domain object from a grammar | Compose built-ins from the grammar | Custom shrinker only where composition is impossible |

Prefer composition over a hand-written generator. A custom `Arbitrary` must implement generation, shrinking and a "can shrink without context" decision; if you write one, test the shrinker itself with a known failing predicate.

## Primitive constraints

| Domain | Constraint | Edge cases to add |
|---|---|---|
| Integer | `min`, `max`, no NaN/infinity | `0`, `1`, `-1`, bounds, `MAX_SAFE_INTEGER` |
| Float | `min`, `max`, no NaN by default | `0`, `-0`, very small, very large, fractional |
| String | `minLength`, `maxLength`, `unit` | empty, one char, Unicode, combining marks, whitespace |
| Array | `minLength`, `maxLength`, uniqueness | empty, one, duplicates, maximum size |
| Record | required keys, optional keys | missing optional, extra keys where allowed |
| Date | range, invalid date policy | epoch, leap day, timezone boundary |
| Constant | `constant`, `constantFrom` | every enum member, including the default |
| Null/undefined | `option`, `constant(null)` | present versus missing versus explicit null |

Use the library's constraint options before filtering. `string({ minLength: 2 })` is cheaper and shrinks better than `string().filter(s => s.length >= 2)`.

## Distribution and edge-case weighting

Uniform generation explores the middle of a domain and under-samples the edges. Property libraries bias toward small values, but they cannot know your product's boundaries.

- Add explicit edge cases with a union: empty, one, maximum, zero, negative, duplicate and Unicode variants.
- Use weighted unions when one shape is more common in production but a rarer shape carries the risk.
- Use `sample`/`statistics` (or the library equivalent) to inspect the actual distribution. Do not trust the distribution you intended.
- Keep the domain honest: if invalid input must be rejected, generate it in a separate property or a separate branch, and assert the rejection.
- Bound size. Arrays of unbounded length, recursive trees without depth limits and long strings make both generation and shrinking expensive.

```ts
const identifier = fc.string({
  unit: fc.constantFrom(..."abcdefghijklmnopqrstuvwxyz0123456789"),
  minLength: 1,
  maxLength: 32,
});

const document = fc.record({
  id: identifier,
  title: fc.string({ maxLength: 200 }),
  tags: fc.uniqueArray(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 8 }),
  parent: fc.option(fc.constant(null), { nil: undefined }),
});

const edgeDocument = fc.oneof(
  fc.constant({ id: "", title: "", tags: [] }),
  document,
  fc.record({ id: fc.constant("a".repeat(32)), title: fc.constant("é".repeat(200)), tags: fc.constant([]) }),
);
```

The exact option names differ by library and major; verify the installed API. The shape of the reasoning does not: constrain, weight, bound and inspect.

## Filtering and preconditions

Filtering is generation followed by rejection. It is correct only when the rejection rate is low.

| Symptom | Meaning | Action |
|---|---|---|
| "Too many discarded runs" warning | Filters reject most values | Constrain the generator instead |
| Test is much slower than expected | Rejection loop dominates | Remove the filter or change the domain |
| Effective sample is tiny | Few accepted values per hundred attempts | Generate only valid values by construction |
| Filter duplicates a constraint | `filter(x => x > 0)` on `integer({ min: 1 })` | Delete the filter |

Preconditions such as `fc.pre(...)` are for genuinely rare exclusions. A precondition that rejects more than a small fraction of runs is a design smell: the test is sampling a domain it does not describe.

## Shrinking

Shrinking searches for a smaller value that still fails. It is not a proof that the reported value is minimal, and it can stop early when the generator cannot express a smaller valid value.

- Read the shrunk input before fixing the bug. It usually identifies the boundary: zero, empty, one duplicate, a single Unicode code point, the smallest failing length.
- Confirm the shrunk input is still valid. If it violates the documented domain, fix the generator or the precondition; otherwise you may fix the wrong bug.
- Look for a custom generator without a shrinker. It produces large, unreadable failures and hides the boundary.
- If the shrink is unreadable, simplify the value type or add a domain-specific `toString`/formatter so the failure report is intelligible.
- Do not disable shrinking to make a test pass. A passing test with shrinking off may still fail on the next seed.
- Keep the original seed and path even after shrinking. The shrunk value is the regression; the seed proves the failure was reachable.

## Custom generators and shrinkers

Write a custom arbitrary only when composition cannot express the domain: a grammar, a checksum-valid identifier, a constrained graph or a value with an invariant that filtering cannot preserve cheaply.

A custom arbitrary needs:

1. **Generation** from the library's random source, returning the value and any context needed to shrink it.
2. **Shrinking** toward simpler values that still satisfy the domain invariant.
3. **A validity check** so a value supplied manually can be shrunk or rejected.
4. **A readable representation** for the failure report.

Test the generator in isolation: sample it, classify it, and run a predicate that fails for a known subset. If the shrinker cannot reach the simplest failing value, fix the shrinker before trusting the property.

## Sources

- fast-check, *Arbitraries* (4.x snapshot; generator paired with shrinker; composites, combiners; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/arbitraries/
- fast-check, *Properties* (4.x snapshot; `fc.pre`, filtering performance; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/properties/
- fast-check, *Arbitrary* API (4.x snapshot; `generate`, `shrink`, `map`, `chain`, `filter`; checked 2026-12-07): https://v4.fast-check.dev/docs/api/classes/Arbitrary/
- fast-check, *Runners* (4.x snapshot; `sample` and `statistics`; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/runners/
- Hypothesis, *Welcome to Hypothesis* (checked 2026-12-07): https://hypothesis.readthedocs.io/en/latest/
