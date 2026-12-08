# Unit-test failure modes and misleading green

## When to load this reference

Load when unit tests are expensive to maintain, pass while bugs escape, or fail without a behaviour change. Use it to diagnose over-mocking, tautology, implementation coupling and shared-state leakage. It assumes the runner and level are already chosen.

## 1. Diagnosis table

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Refactor breaks many tests, behaviour unchanged | Implementation coupling | Are private methods, call order or internal state asserted? | Assert the public result and required side effects |
| Green unit tests, broken integration | Wrong level or mock drift | Is the risky boundary doubled? | Move the risk to integration or contract; keep one honest boundary test |
| Test passes against a plausible bug | Weak oracle | Would inverting a condition still pass? | Strengthen the assertion or add the missing case |
| Expected value equals actual by construction | Tautology | Is the expectation computed with the same helper? | Use a literal, table or independent model |
| Test fails alone, passes in the file | Shared module state | Cache, singleton, env or fixture mutated earlier | Reset state; create per-test data |
| Test passes alone, fails in the suite | Global registry or process state | Listeners, timers, working directory | Clean up and isolate |
| Failure takes minutes to diagnose | Poor message or hidden setup | Does the name identify the input? | Name the case; put arrange close to the assertion |
| Coverage rises, confidence does not | Coverage theater | Are lines executed without assertions? | Map tests to risks and failure paths |
| Many near-identical cases | Table without a rule | Do cases differ by class or only cosmetically? | Keep representatives and boundaries |
| Test cannot be written without changing production | Wrong boundary or missing seam | Is the unit entangled with IO or framework context? | Extract logic or move up a level; propose a seam |
| Mock accepts a payload production rejects | Mock drift | Was the fixture generated or observed? | Validate the fixture; add a contract test |
| Tests fail at midnight or in another timezone | Uncontrolled time | Is the clock injected? | Inject or freeze; pin timezone and locale |

## 2. Over-mocking

Signals:

- the test creates five or more doubles for one small unit;
- every assertion is about a mock being called;
- the real logic under test is a thin wrapper around mocked calls;
- a production change to a collaborator does not break any test;
- the test is longer than the code under test.

Recovery:

1. Identify the behaviour the test claims to prove.
2. Keep the subject and any pure collaborators real.
3. Replace only the collaborator that owns IO or nondeterminism.
4. Prefer a small fake with real semantics over a large generated mock.
5. Move boundary risk to integration or contract and state what is no longer unit-proven.
6. Delete assertions that only restate the implementation.

A unit test with no doubles is often the strongest: pure logic should not need them.

## 3. Tautology and green-wash

| Pattern | Why it proves nothing | Fix |
|---|---|---|
| Expected value computed by the same function | The test repeats the implementation | Literal or independent model |
| Assertion on the mock's own return value | Tests the mock | Assert the unit's output |
| `expect(result).toBeDefined()` for a meaningful value | Almost anything passes | Assert the value or invariants |
| Whole-object snapshot with no review | Accepts wrong fields | Assert the fields the caller uses |
| Test that catches every error | Hides the failure | Assert the specific error and rethrow unexpected ones |
| Test that skips when a dependency is missing | Silent coverage loss | Fail or mark explicitly; report the gap |
| Assertion loosened until green | Encodes current behaviour as correct | Re-derive the expectation from the rule |
| Call-count assertion on an internal helper | Couples to implementation | Assert the observable effect |
| Test only the happy path | Denied and failure branches unproven | Add cases tied to risks |

A test is green-wash when its failure would not change a decision. Ask: "What bug would this catch, and would the team act on it?" If there is no answer, delete or rewrite it.

## 4. Implementation coupling

| Coupled assertion | Better assertion |
|---|---|
| `service.repo.save` called once | The saved entity is returned or queryable through the fake |
| Helper called before mapper | The final mapped value is correct |
| Private field equals a value | The public getter or rendered result reflects it |
| Log message contains a phrase | The error type or user-visible message is correct, unless the log is an audited contract |
| Exact call order of independent collaborators | Required ordering only where the protocol demands it |
| Internal cache populated | The second call returns the correct result without a real refetch |
| Module imported a specific implementation | The configured adapter produces the right behaviour |

Use interaction assertions for contracts: emitted events, audit records, debounce saves, required external calls. Say why in the test name or a one-line comment.

## 5. Order dependence and shared state

Reproduce:

1. Run the failing test alone.
2. Run its file.
3. Run the file in reverse or randomized order.
4. Run with the worker count CI uses.
5. Repeat the file to expose accumulation.

Common causes: a mutable fixture, a module-level cache, an environment variable, a fake clock not restored, a listener added per test, a temp file with a fixed name, or a singleton client with auth state.

Fix the cause, not the order. Skipping a test or serialising the file hides the defect.

## 6. Test review questions

- What contract does this test protect, and who depends on it?
- Which inputs are controlled, and which are implicit?
- Which double is used, and what does it prevent the test from seeing?
- Would a plausible bug still pass?
- Does the name describe the behaviour and the distinguishing input?
- Is the expected value independent of the implementation?
- Does the test leave state behind for the next one?
- Is this the cheapest level that can detect the failure?
- What is deliberately left to integration, and is that recorded?

## 7. When to stop and escalate

Stop and propose a design change when:

- the unit cannot be constructed without a live connection, request context or global platform;
- testing the behaviour requires reaching into private internals;
- the only way to make the test pass is to weaken the assertion;
- the collaborator contract is unknown and the double would encode a guess;
- the case is really about SQL, serialization, transport, authorization middleware or browser behaviour.

State the missing seam or the correct level, and leave the risk uncovered rather than claiming false coverage.

## Sources

- Martin Fowler, *Mocks Aren't Stubs* (accessed 2026-12-07; interaction coupling and test-double tradeoffs): https://martinfowler.com/articles/mocksArentStubs.html
- Martin Fowler, *TestDouble* (accessed 2026-12-07): https://martinfowler.com/bliki/TestDouble.html
- Martin Fowler, *The Practical Test Pyramid* (accessed 2026-12-07; unit-test limits): https://martinfowler.com/articles/practical-test-pyramid.html
- Google Testing Blog, *Test Sizes* (accessed 2026-12-07; small-test properties): https://testing.googleblog.com/2010/12/test-sizes.html
- Vitest, *Mocks* (accessed 2026-12-07; hoisting and module-mock pitfalls, anchor 5.1.2): https://vitest.dev/api/mock
- Jest, *Mock Functions* (accessed 2026-12-07; module factories and reset behaviour, anchor 30.5.2): https://jestjs.io/docs/mock-functions
- ISTQB, *Certified Tester Foundation Level syllabus* (test-design vocabulary; accessed 2026-12-07): https://www.istqb.org/
