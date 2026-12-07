# Doubles and seams for unit tests

## When to load this reference

Load when choosing what to replace in a unit test, when a test has accumulated mocks that break on every refactor, or when deciding whether a seam should exist at all. It covers the double taxonomy, seam patterns, mock drift and worked examples. Runner-specific mock APIs belong to `vitest-tests` or `jest-tests` (planned).

## 1. Start from the contract

Before choosing a double, write what the unit promises:

| Question | Example |
|---|---|
| Inputs | `(subtotal, coupon, memberTier)` |
| Output | `{ total, appliedDiscounts }` |
| Errors | `InvalidCouponError` for expired or unknown codes |
| Side effects | One audit event per applied discount |
| Not the contract | Which internal helper computed the total, call order of pure helpers |

Replace a collaborator only when the test cannot control or observe the contract through it. If the collaborator is pure and cheap, call the real one; if it performs IO, replace it at the smallest boundary that owns the IO.

## 2. Decision table

| Need | Least powerful choice | Reason |
|---|---|---|
| Fill an unused parameter | Dummy value | The path must not depend on it |
| Return a fixed value or error | Stub | Only the response matters |
| Observe that a required call happened | Spy | The interaction is part of the contract |
| Enforce an exact protocol sequence | Mock, sparingly | Order is genuinely required |
| Preserve repository, queue or clock semantics | Fake with real behaviour | Logic depends on state, not just a return value |
| Control the network boundary | Local HTTP fake or MSW | Serialization and status semantics stay real |
| Control time | Injected clock or runner fake timers | Avoids wall-clock coupling |
| Control IDs or randomness | Injected generator or fixed sequence | Reproducible identifiers |

Prefer a hand-written fake when the interface is small; prefer the project's existing fake or test utility when one exists. A generated mock of a large interface often encodes more assumptions than the test needs.

## 3. Double reference

| Double | State | Verifies | Configured with | Typical failure |
|---|---|---|---|---|
| Dummy | None | Nothing | A value | Accidentally used by the path |
| Stub | Canned | Output only | Return or throw | Response shape drifts from production |
| Spy | Real or stub plus recording | Calls and arguments | Wrapped implementation | Asserting incidental order |
| Mock | Expectations | Calls and order | Expected protocol | Refactor breaks a behaviour-preserving test |
| Fake | Working minimal implementation | Behaviour through the interface | In-memory state | Fake semantics diverge from the real dependency |

"Mock" is often used loosely for any double. In a review, ask what the double provides and what the test asserts; the label matters less than the coupling it creates.

## 4. Seams

A seam is a place where behaviour can be changed without editing the code under test.

| Seam | Example | Cost | Prefer when |
|---|---|---|---|
| Parameter | Pass `now` or `fetchImpl` as an argument | Low; explicit | The value varies by caller or test |
| Constructor or factory | Inject a repository or clock | Low to moderate | The unit owns a long-lived collaborator |
| Port interface | `PaymentGateway` with a real and fake adapter | Moderate; design work | Multiple implementations or external boundary |
| Module boundary | Import a small adapter module and replace it at the boundary | Low but implicit | The language makes injection awkward |
| Process boundary | Spawn a local server or use a sandbox | High | Only the real protocol proves the risk |
| Global patch | Replace a global function or environment variable | Lowest, most fragile | No better seam exists and the global is the platform |

Rules:

- Do not add a seam only to make a private method testable. Test the public behaviour or move the logic into a named unit.
- Do not mock the module that contains the behaviour under test. That proves the mock.
- Do not introduce an interface with one implementation and no variation unless it marks a real architectural boundary.
- If a seam requires changing production code, keep the change small, behaviour-preserving and reviewed separately.

## 5. Worked examples

### Pricing rule with a clock and a repository

- Unit: `quote(subtotal, coupon, member, now)`.
- Real: pure rounding and discount arithmetic.
- Fake clock: fixed instant before and after coupon expiry.
- Fake repository: in-memory coupon store with expiry and usage count.
- Assert: returned total, applied discount list and the audit event the caller receives.
- Do not assert: the repository lookup order or the internal helper names.

### Adapter with an HTTP dependency

- Unit: `mapProviderResponse(payload)`.
- Stub only the parsed payload; do not stub the HTTP client inside the mapper.
- Add one integration or contract test for the real response shape.
- If the adapter owns retries, fake the client with a scripted sequence of timeout, 5xx and success, and assert the bounded retry result.

### Event-emitting service

- Use a spy on the emitter only if "one event with this payload" is the contract.
- Assert the event payload and count; do not assert the internal call sequence that produced it.
- If the event schema is published, add a contract or schema test instead of duplicating the schema in the unit.

### Authorization predicate

- Use a table of role, resource, tenant and expected decision with the real predicate.
- Do not stub the policy engine to allow. That makes the test tautological.
- For denial paths that depend on a real session or database, use `testing-integration`.

## 6. Mock drift

Mock drift is the gap between what the double returns and what production actually produces.

| Drift | Symptom | Prevention |
|---|---|---|
| Field renamed or removed | Unit green, integration or production fails | Generate fixtures from a schema or recorded response |
| Nullability changed | Unit never sees the null case | Keep a contract test for the published shape |
| Status or error code changed | Error branch not exercised | Assert the real error mapping at the boundary |
| Pagination or envelope changed | Unit passes a shape the client cannot parse | Use one shared fixture type and validate it |
| Timezone or format changed | Unit passes a string production rejects | Parse and validate in the fake, not just pass through |
| Behavioural semantics changed | Fake is simpler than the real dependency | Keep the fake small and test it, or use a sandbox |

Constrain fakes to observed behaviour. When the real dependency is available in a sandbox, add one test that proves the contract the fake assumes.

## 7. Over-mocking checklist

- [ ] Every double controls an input the test needs or observes a contract interaction.
- [ ] The behaviour under test is real, not mocked.
- [ ] No double encodes a response shape that no real caller produces.
- [ ] Refactoring internals without changing behaviour does not break the test.
- [ ] The test would fail if the collaborator returned a wrong but plausible value.
- [ ] At least one integration or contract test covers the boundary the doubles replace.
- [ ] The test name describes the behaviour, not the mocked call.

If more than two or three collaborators are replaced in a small unit, the boundary is probably wrong. Extract a smaller unit, introduce a meaningful port or move the case to integration.

## Sources

- Martin Fowler, *TestDouble* (accessed 2026-12-07): https://martinfowler.com/bliki/TestDouble.html
- Martin Fowler, *Mocks Aren't Stubs* (accessed 2026-12-07): https://martinfowler.com/articles/mocksArentStubs.html
- Vitest, *Mocks* (accessed 2026-12-07; `vi.fn`, `vi.spyOn`, module mocks and hoisting, anchor 5.1.2): https://vitest.dev/api/mock
- Jest, *Mock Functions* (accessed 2026-12-07; `jest.fn`, `jest.spyOn` and module factories, anchor 30.5.2): https://jestjs.io/docs/mock-functions
- MSW, *Introduction* (accessed 2026-12-07; network-boundary mocking instead of module mocks, anchor 3.0.9): https://mswjs.io/docs/
- Martin Fowler, *The Practical Test Pyramid* (accessed 2026-12-07; unit-level confidence limits): https://martinfowler.com/articles/practical-test-pyramid.html
