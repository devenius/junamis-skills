# Strategy: risk, levels and portfolio shape

## When to load this reference

Load when the task is broad enough that the level mix is still open: a new service, a suite that needs rebalancing, a release-evidence question, or a disagreement about pyramid versus trophy. Use it to rank risks, compare levels and write a decision record. It assumes the task is not a single runner or framework question.

## 1. Risk register

Keep five to ten rows. More than ten usually means the scope is a programme, not a change.

| Field | Values | Why it changes the choice |
|---|---|---|
| ID | `R1`, `R2`, … | Traceability from risk to test to evidence |
| Failure | "A refund is applied twice" | Name the failure, not the module |
| Harm | money, safety, privacy, access, trust, data loss | Sets impact and the acceptable residual risk |
| Likelihood | low / medium / high, with a reason | Prevents ranking by fear alone |
| Blast radius | one user, tenant, region, all users | Determines whether a canary or staged check is needed |
| Reversibility | automatic, manual, irreversible | Irreversible actions need stronger pre-release evidence |
| Change frequency | rare / weekly / continuous | Hot code earns more automated coverage |
| Exposure | internal, authenticated, public, regulated | Drives security and privacy cases |
| Current evidence | test name and level, or `none` | Distinguishes covered from falsely covered |

Impact and likelihood are enough to order the list. Do not invent a numeric score with false precision; a labelled matrix reviewed with the owner is more honest. If the project already uses a risk framework, reuse its vocabulary and keep the mapping.

### Coverage honesty

Mark each risk `covered` (name the test and level), `falsely covered` (a test exists but mocks the risky boundary, asserts an implementation detail or has no oracle) or `uncovered`. A fourth state, `unobservable`, means the system emits no signal that could distinguish pass from fail; fix observability or the design before claiming coverage.

## 2. Level economics

| Level | Real dependencies | Typical feedback | Detects | Cannot detect | Cost drivers |
|---|---|---|---|---|---|
| Unit | None or in-memory | Milliseconds | Rules, branches, boundaries, errors | SQL, transport, serialization, wiring, browsers | Number of cases and fixture complexity |
| Integration | Database, broker, HTTP stack, cache | Seconds | Schema, queries, transactions, middleware, DTO shape | Full user journey, deployed topology | Provisioning, migrations, cleanup, parallelism |
| End-to-end | Deployed product or production-like build | Tens of seconds to minutes | Journeys, auth, navigation, streaming, deployed config | Precisely which layer failed | Browser time, data setup, flake, artifacts |
| Contract | Recorded or generated interface | Fast to seconds | Request/response and event compatibility | Behaviour behind the interface | Tooling and provider-state maintenance |
| Property | Unit or integration harness | Varies | Invariants across generated inputs | Anything outside the modelled property | Generator and shrinker quality |
| Visual | Real browser plus baselines | Seconds per state | Layout and appearance regressions | Semantic or behavioural correctness | Baseline storage and environment drift |
| Load | Deployed or production-like environment | Minutes to hours | Capacity, saturation, tail latency | Functional correctness | Environment, safety and analysis time |
| Exploratory | Human plus tooling | Hours | Unknown unknowns, usability, abuse paths | Repeatable regression protection | Skilled people time |

The cheapest level is the one that can fail for the right reason, not the one with the lowest runtime. A unit test that cannot see the bug is infinitely expensive relative to its value.

## 3. Portfolio shapes

| Shape | Description | Fits when | Risk |
|---|---|---|---|
| Pyramid | Many unit, fewer integration, few end-to-end | Stable domain logic, clear seams, fast unit suite | Ignores wiring risk if applied mechanically |
| Trophy | Few unit, most coverage at integration, small end-to-end layer | CRUD and data-heavy products, framework-centric apps | Integration environment becomes a bottleneck |
| Honeycomb | Thin unit layer, broad integration, targeted end-to-end | Services with heavy configuration and third parties | Requires strong provisioning and isolation |
| Journey-first | Small number of critical end-to-end journeys plus targeted lower tests | Safety-, money- or compliance-critical products | Expensive and flaky without discipline |

Choose by where failures occur and where they are cheap to observe. Record the shape as an outcome, not a rule. A migration from one shape to another needs an incremental path and a deletion plan for redundant tests.

## 4. Selection decisions

| Question | Lower level is enough when | Escalate when |
|---|---|---|
| Is the rule correct? | Inputs and outputs are observable in isolation | The rule depends on a real schema, transport or framework context |
| Does persistence work? | An in-memory repository preserves semantics | SQL dialect, constraints, transactions or pooling matter |
| Is the API correct? | A direct handler call covers parsing and response | Middleware, auth, cookies, network or deployment matter |
| Do services agree? | Both sides share a versioned schema and a contract test | Only a real deployment proves the interaction |
| Does the user journey work? | Component and integration tests cover the states | Focus, navigation, streaming, clipboard or layout are the risk |
| Is it fast enough? | A micro-benchmark answers a local question | The decision depends on production traffic or capacity |

Escalation triggers are part of the design. Write them down so a future change does not silently leave the risk uncovered.

## 5. Worked decision records

### Record A — Checkout suite takes 40 minutes

- Risks: double charge (`R1`), tax rounding (`R2`), expired coupon (`R3`), payment-provider timeout (`R4`), address validation (`R5`).
- Levels: `R2` and `R5` at unit; `R3` and `R4` at integration with a provider sandbox or stub; `R1` at integration for idempotency plus one end-to-end purchase journey.
- Oracle: exactly one charge, persisted order state, stable error envelope, no duplicate event.
- Determinism: fixed clock, seeded IDs, per-worker database schema, provider timeout controlled by the test.
- Not automated: visual polish of the confirmation page; covered by one reviewed screenshot and a manual check.
- Evidence: focused tests, full gate under the CI worker count, one observed failing-first run per new risk.

### Record B — New payments provider before launch

- Risks: decline handling, duplicate webhook, currency rounding, refund reversal, provider outage, secret leakage.
- Levels: unit for amount and currency rules; integration against the provider sandbox plus a contract test for the webhook schema; fault injection for timeout and duplicate delivery; one end-to-end decline-and-retry journey.
- Explicit non-goals: load testing the provider (not owned), production penetration test (separate approval), full browser matrix.
- Completion: sandbox evidence with provider version, idempotency proof, deny-path cases, and a named owner for sandbox drift.

### Record C — Legacy suite with no CI

- Start with the commands that exist and one repeatable environment. Inventory tests by level and runtime; mark dead, duplicated and order-dependent tests.
- Pick the two highest-harm risks and add one honest test for each. Do not rewrite the suite.
- Introduce the full gate only after the focused path is reliable. Deleting a redundant test is a successful outcome.

## 6. Decision record

Record the decision, risks, levels and oracles, determinism controls, exclusions, evidence commands and artifacts, owner and next review date. One page is enough; a template that grows beyond a page stops being read.

## 7. Anti-patterns

- A pyramid percentage target with no risk mapping.
- Copying a big-tech portfolio shape into a product with different failure economics.
- Treating coverage, test count or runtime as the goal.
- Automating every acceptance criterion at the UI because it is visible there.
- Keeping a test because it took effort to write, not because it detects a risk.
- Adding a level without naming what it can detect that the lower level cannot.

## Sources

- Martin Fowler, *The Practical Test Pyramid* (accessed 2026-12-07): https://martinfowler.com/articles/practical-test-pyramid.html
- Martin Fowler, *Test Pyramid* (accessed 2026-12-07): https://martinfowler.com/bliki/TestPyramid.html
- Google Testing Blog, *Test Sizes* (accessed 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- Playwright, *Best Practices* (accessed 2026-12-07; isolation and user-facing coverage): https://playwright.dev/docs/best-practices
- ISTQB, *Certified Tester Foundation Level syllabus* (vocabulary and risk-based concepts; accessed 2026-12-07): https://www.istqb.org/
