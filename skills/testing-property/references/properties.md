# Property formulation

## When to load this reference

Load when choosing what to assert, deciding whether an invariant is worth testing, or reviewing a property that passes too easily. Use it before writing generators: a weak or tautological claim cannot be rescued by a better generator.

## What makes a property

A property is a universally quantified claim over a described input domain:

> for every `x` in `D` such that `P(x)` holds, `Q(x)` is true.

All three parts matter. `D` defines what was sampled, `P` defines what was excluded, and `Q` is the falsifiable claim. If you cannot state all three, you have a test idea, not a property.

| Part | Question | Failure if omitted |
|---|---|---|
| Domain `D` | Which values can reach this code? | The generator misses the input class that breaks it |
| Precondition `P` | Which values are invalid or out of scope? | Invalid inputs are reported as product bugs |
| Claim `Q` | What must hold for every remaining value? | The test asserts nothing meaningful |

## Property taxonomy

| Shape | Claim | Good for | Common mistake |
|---|---|---|---|
| Round-trip / inverse | `decode(encode(x)) = x` | Serializers, codecs, compression, encryption with a test key | Encoder and decoder share the same wrong assumption |
| Idempotence | `f(f(x)) = f(x)` | Normalizers, migrations, cleanup, formatting | `f` is the identity, so the property is trivial |
| Invariance | A transformation preserves a structure | Sorting, filtering, mapping, pagination | Forgetting duplicates, order or stability |
| Commutativity | `f(a, b) = f(b, a)` | Merges, set operations, additive calculations | The operation is not actually commutative on the domain |
| Associativity | `f(f(a, b), c) = f(a, f(b, c))` | Concatenation, composition, batching | Floating-point or overflow behavior changes the result |
| Monotonicity | Larger input gives an ordered result | Pricing tiers, ranking, rate limits | The domain has regions where the rule does not apply |
| Conservation | Total value is preserved | Accounting, inventory, allocation, splits | Rounding or fees are omitted from the model |
| Oracle / model | Real result equals a simplified model | Caches, state machines, editors, schedulers | The model grows into a copy of the implementation |
| Metamorphic | A known input change produces a known output change | Systems with no practical oracle | The relation is not part of the contract |
| Does not throw | No crash for arbitrary input | Parser hardening, first smoke property | It says nothing about correctness |

The weakest useful property is "does not throw". It can be a starting point for a parser or decoder, but it must be followed by a structural or oracle property before it counts as evidence of correct behavior.

## Formulation checklist

1. **Name the unit and the contract.** One function, command or endpoint; one documented promise.
2. **Quantify over the real domain.** Include empty, zero, negative, duplicate, maximum-size, Unicode and malformed values where the contract says they are accepted or must be rejected.
3. **State the exclusions.** "Valid documents only" is acceptable if the generator enforces it and a separate test covers invalid input.
4. **Choose an independent oracle.** A model, specification, inverse function or structural invariant that a wrong implementation would not satisfy.
5. **Check falsifiability.** Write down one plausible bug that the property would catch. If you cannot, strengthen the claim or drop it.
6. **Check non-triviality.** Confirm the property is not true by construction. A property that restates the implementation is a change detector, not a correctness test.
7. **Keep it readable.** A reviewer should understand the claim without reading the generator. Put domain setup in named helpers.
8. **Record the evidence.** Property text, domain, run count, seed, counterexample and retained regression belong in the change description.

## Tautology and weak-oracle traps

| Trap | Example | Why it fails | Fix |
|---|---|---|---|
| Same-path oracle | `expect(f(x)).toBe(f(x))` | Compares the function to itself | Use an independent model or known identity |
| Restating the code | Property reimplements the branch logic it checks | Any bug is copied into the oracle | Assert an external invariant or specification |
| Identity property | `normalize(x)` returns `x` unchanged | The property is true for the wrong reason | Use an input that requires normalization |
| Constant output | The function ignores the input | Every property passes | Add an input-sensitivity assertion |
| Over-mocked oracle | The mock returns the expected answer | Tests the mock, not the product | Move the oracle to a real boundary or pure model |
| Tautological precondition | `fc.pre(true)` or a filter that accepts everything | Exclusion does nothing | Remove it or make the domain explicit |
| Vacuous universal | The generator only produces one value | "For all" means "for this one" | Inspect `sample`/`statistics`; widen the generator |

A useful review question: "If I deleted the implementation and returned a plausible wrong answer, would this property fail?" If the answer is no, the property is decoration.

## Worked formulations

**Round-trip.** "For every valid document produced by the schema, `decode(encode(doc))` deep-equals `doc`." The generator must produce schema-valid documents, including empty objects, Unicode strings and nested arrays. The oracle is the original document, not the encoder's output.

**Invariance.** "For every list of integers, sorting preserves the multiset of elements and the result is non-decreasing." The generator must include duplicates, negative values and empty lists. A stable-sort claim needs a separate property about equal-key order.

**Conservation.** "For every split of a non-negative amount into non-negative parts, the sum of the parts equals the original amount." The generator must constrain parts to sum correctly, or the property must define how rounding is handled.

**Metamorphic.** "For every non-empty list, reversing it twice returns the original list." This is cheap and independent of the sorting implementation. It does not replace a correctness oracle but catches whole classes of transformation bugs.

**Model-based.** "For every command sequence allowed by the model, the real cache returns the same value as the map model and never exceeds its capacity." The model is a map plus a size counter, not a second cache implementation.

## Reporting a property

Record the following so another person can judge and replay it:

- the property sentence, including domain and exclusions;
- the generator shape and edge cases;
- run count, seed, path and library version;
- the shrunk counterexample and why it is domain-valid;
- the retained example regression;
- what the property does not prove: sampled distribution, run count, performance, security or UI behavior.

## Sources

- fast-check, *Properties* (4.x snapshot; `fc.property`, `fc.pre`, predicate semantics; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/properties/
- fast-check, *Arbitraries* (4.x snapshot; generator plus shrinker contract; checked 2026-12-07): https://v4.fast-check.dev/docs/core-blocks/arbitraries/
- Hypothesis, *What is Property Based Testing?* (David R. MacIver, 2016-05-14; checked 2026-12-07): https://hypothesis.works/articles/what-is-property-based-testing/
- Hypothesis, *Welcome to Hypothesis* (checked 2026-12-07): https://hypothesis.readthedocs.io/en/latest/
