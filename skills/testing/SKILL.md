---
name: testing
description: "Design a risk-based test portfolio: rank product and engineering risks, choose the cheapest level that can detect each failure, set determinism and evidence rules, and decide which testing capability to use or drop. Use for suite strategy, release evidence, or a slow and distrusted test suite. Does not teach runner APIs, browser selectors or container mechanics."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: testing
  category: testing-quality
  kind: workflow
---

# Testing

A test is evidence, not a deliverable. Start from the failures that would hurt users or corrupt data, choose the lowest level that can actually observe each one, and state what a reviewer may conclude when it passes. Everything else — more tests, higher coverage, a new runner — is cost without a decision.

## Purpose and activation

Activate when the task is to:

- decide what to test, at which level, and what to delete from an existing suite;
- define acceptance evidence for a new service, feature, migration or release;
- diagnose a suite that is slow, flaky, distrusted or dominated by end-to-end runs;
- answer "what evidence do we need before enabling this for all users?";
- reconcile conflicting test advice, coverage targets and release gates at portfolio level;
- choose among `testing-unit`, `testing-integration`, `testing-end-to-end`, `testing-contract`, `testing-regression`, `testing-test-data`, `testing-visual`, `testing-property` and `testing-load`.

Outcome: a short risk register, an explicit level and oracle for each top risk, a determinism policy, a measurable run and reporting plan, and a named list of what will not be tested.

## When not to use

- The question is a runner API, configuration flag or fake-timer detail: use `vitest-tests` or `jest-tests` (planned); apply `testing-unit` and the runner's official docs meanwhile.
- The journey and tool are already chosen and the task is to write the Playwright spec: use `playwright-flows` (planned); load `testing-end-to-end` only for journey selection.
- The task is only to write isolated unit cases for one module: use `testing-unit`.
- The task is only to provision a database or broker for a repository test: use `testing-integration`.
- The task is production latency diagnosis, capacity planning or incident response: use `performance` or the incident skill; a test suite is not a production measurement.
- The request is to raise a coverage number, install a tool or enable retries without naming a risk: clarify the decision first; do not treat the activity as strategy.
- A release is currently failing users: stabilise, roll back and use incident response before portfolio work.

## Project discovery

Record before recommending levels or tools:

1. **Product and harm.** Critical journeys, money movement, permissions, personal data, regulatory exposure and irreversible actions.
2. **Architecture and deployment.** Monolith or services, synchronous or event-driven, independently deployed parts, third parties, data stores and the production topology.
3. **Current suite.** Runners and versions, level mix, runtime, flake rate, quarantine list, coverage reports, ownership and the exact focused and full commands.
4. **Pipeline.** What runs per commit, per merge and per release; service containers, browsers, shards, retries, artifact retention and time budget.
5. **Defect history.** The last several production incidents and escaped defects, with the detection gap for each. This is stronger evidence than a coverage percentage.
6. **Constraints.** Language and framework conventions, test data policy, secrets handling, environments available, approval needed for load or destructive tests, and accessibility or compliance obligations.
7. **Acceptance.** Which decisions depend on the result: merge, deploy, enable a flag, migrate a tenant or sign off a release.
8. **Versions.** Read the lockfile and configuration for runners, browsers, contract tools and container tooling. Verified anchors at authoring were Vitest 5.1.2, Jest 30.5.2 and MSW 3.0.9; the installed versions decide which APIs and defaults apply.

If the suite cannot reach a dependency that carries the risk, record that as an uncovered risk before proposing more tests.

## Workflow

1. **Frame the decision.** Write one sentence: "We need enough evidence to …". If no decision changes, this is not a strategy task.
2. **Build a risk register.** List five to ten items with an ID, the failure, the user or data harm, likelihood, blast radius, reversibility and change frequency. Rank with a product or domain owner, not by intuition alone. Keep the register short enough to review.
3. **Audit existing coverage honestly.** For each risk mark `covered` (name the test and level), `falsely covered` (a test exists but cannot fail for this reason), or `uncovered`. A mock of the risky boundary is false coverage, not coverage.
4. **Choose the level and the oracle.** For each top risk, select the lowest level that can observe the real failure. Name the oracle: exact value, invariant, state transition, persisted row, status and schema, reference implementation, or a recorded human judgement. If you cannot say what makes the run fail, do not write the test yet.
5. **Escalate only for a reason.** Move up a level when the risk is in wiring, serialization, browser behaviour, deployment topology, a third party or cross-service compatibility. Do not duplicate a rule at every level.
6. **Shape the portfolio.** Compare the proposed mix against feedback time, runtime budget, flake cost and failure precision. Pyramid, trophy and honeycomb are context-dependent descriptions, not targets. A small product with one critical journey may need proportionally more end-to-end coverage than a large one.
7. **Design the cases across the risk.** For each risk cover the happy path plus the applicable boundary, invalid input, authorization denial, dependency failure, retry or replay, and recovery. Delegate fixture mechanics to `testing-test-data`.
8. **Set the determinism policy.** Name controls for clock, timezone, randomness, network, ordering, parallelism, locale, feature flags and data residue. A test that passes only on retry is a defect in the test or the system until proven otherwise.
9. **Prove the evidence can fail.** Break the behaviour or revert the fix and observe the intended test fail for the intended reason. Record the observation; a test that has never been red is unverified.
10. **Run, measure and report.** Run the focused suite, then the full gate. Record duration, flake behaviour, what changed and what remains unexercised. Coverage is a diagnostic, never the completion criterion.
11. **Maintain the portfolio.** Give every suite an owner. Delete or replace tests that no longer map to a risk. Quarantine only with an owner, a reason and a fix date.

### Level economics

| Level | Fidelity | Speed and cost | Failure precision | Best for | Weakness |
|---|---|---|---|---|---|
| Unit | Low; collaborators replaced | Fast, cheap | High, points at a rule | Logic, boundaries, validation, policy | Cannot prove wiring, SQL, transport or UI |
| Integration | Real boundary, partial product | Moderate; provisioning cost | Medium-high | Persistence, transactions, HTTP, broker, serialization | Environment drift and slow setup |
| End-to-end | Full product path in a browser | Slow, expensive, flake-prone | Low; many causes per failure | Critical journeys, auth, navigation, streaming | Diagnosis and parallel isolation |
| Contract | Interface compatibility | Fast to moderate | High at the boundary | Independently deployed services and events | Does not prove end-to-end behaviour |
| Property | Many generated inputs | Moderate to high | High for invariants | Parsers, codecs, arithmetic, state machines | Oracle and generator quality |
| Visual | Rendered appearance | Moderate; baseline storage | Medium; environment-sensitive | Layout contracts and regressions | False diffs and rubber-stamped baselines |
| Load | Production-like workload | High; environment and safety cost | Low for functional bugs | Capacity, saturation, tail latency | Not a correctness oracle |
| Exploratory | Human judgement | People time | Variable | Unknown unknowns and usability | Not repeatable by itself |

### Selection rule

Choose the lowest level that can fail for the right reason. Record the escalation trigger, not just the chosen level.

| Signal | Primary capability |
|---|---|
| Rule, parser, calculation, boundary or state machine in one unit | `testing-unit` |
| Real database, repository, migration, transaction, HTTP handler or broker | `testing-integration` |
| A critical user journey through the deployed UI | `testing-end-to-end` |
| Compatibility between separately deployed consumer and provider | `testing-contract` |
| A specific production defect needs reproduction and minimisation | `testing-regression` |
| Fixtures, factories, seeds, privacy or data drift | `testing-test-data` |
| Screenshot, responsive, theme or accessibility regression | `testing-visual` |
| Input space too large for examples but an invariant exists | `testing-property` |
| Capacity, saturation, tail latency or endurance | `testing-load` |
| The portfolio itself: levels, cost, gaps and evidence | `testing` (this skill) |

Load one child plus at most one cross-domain skill for a narrow task. Never load all nine because the word "testing" appeared.

## Correctness, security, performance and operations

**Correctness.** Every risk needs an oracle that can distinguish pass from fail. Assert the observable contract and the absence of the wrong outcome. Prefer a failing-first check or a deliberate mutation over confidence in a green run. A passing test that would also pass against a plausible bug is decoration.

**Security.** Authorization belongs at the server or data boundary, not in hidden UI. Include unauthenticated, wrong role, wrong tenant, expired session and denied mutation cases where the risk exists. Never put production credentials, tokens or customer records in fixtures, logs or failure artifacts. Load-testing, penetration testing and destructive cleanup need named approval and a stop condition.

**Performance.** Treat suite runtime as a budget: a slow gate gets bypassed. Reserve expensive levels for risks that need them, keep test data small, and avoid sleeps and oversized snapshots. Distinguish functional evidence from performance evidence; a test suite does not establish production latency or capacity.

**Operations.** Make failure output actionable: scenario name, expected versus actual, seed, command and artifact location. Capture enough context to reproduce without rerunning blindly. Retries are triage, not determinism. Keep ownership and a review date on quarantined tests.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Coverage theater | High line coverage, risky failure never asserted | Map coverage to risks; add oracles and failure-path cases; stop reporting coverage as a target |
| Inverted portfolio | Most runtime in end-to-end tests; long feedback; chronic flake | Rebalance to boundary tests and keep only critical journeys at the top |
| False coverage from mocks | The risky dependency is stubbed; mock changes hide real breakage | Move that risk to integration or a contract test; constrain the double to observed behaviour |
| Test never observed red | New test passed on first run and against a broken build | Break the behaviour, confirm the specific failure, restore; otherwise treat as unverified |
| Oracle-free assertion | Test asserts a call happened or a snapshot exists, not an outcome | Rewrite around status, persisted state, visible result or invariant |
| Shared mutable fixtures | Passes alone, fails together or in parallel | Per-test data, unique identifiers, reset state; randomise order to confirm |
| Retry-to-green | CI green only because failures are retried | Capture the first failure, fix the cause or quarantine with an owner; report residual flake |
| Blanket quarantine | Skipped tests accumulate with no owner | Require owner, reason and expiry; delete tests that no longer cover a risk |
| Snapshot absorption | Large baseline changes approved without review | Assert the contract explicitly; review every diff or remove the snapshot |
| Unsafe target | Tests or load point at production or shared staging | Stop; use an isolated environment, synthetic data and explicit approval |
| Unverified claim | Report says "covered" without a run or a named test | Mark `unverified`, state the missing environment and keep the decision open |

## Verification and completion criteria

Use the project's real commands; never invent one. Record exact output.

- Focused run for each new or changed test, then the full suite, type check and lint.
- Determinism check: run the new tests alone, with the file, repeatedly and at the worker count CI uses.
- Mutation check: one deliberate break observed to fail the intended test, then restored.
- Risk trace: every top risk has a level, a named test and an oracle, or is explicitly accepted as uncovered.
- Runtime and flake: current duration, budget, retry policy and quarantine list with owners.

Complete when:

- five to ten concrete risks are ranked with an owner-visible rationale;
- each selected level is the cheapest that can detect the failure, with escalation triggers recorded;
- every test has an oracle and a scenario name that describes the failure, not the implementation;
- determinism controls are named and shared fixtures are removed;
- the chosen children are justified and the rest are deliberately excluded;
- coverage claims, unrun checks and residual risks are reported honestly;
- no secret or real customer data appears in fixtures, logs or artifacts.

## Related first-party skills

Children are advisory and independently selectable. Load only those the risk requires.

- `testing-unit` — isolated behavior, seams, boundaries and doubles for fast feedback.
- `testing-integration` — real dependencies, provisioning, isolation, migrations and cleanup.
- `testing-end-to-end` — a few critical journeys with stable selectors and deterministic state.
- `testing-contract` — consumer, provider and schema compatibility across deployments.
- `testing-regression` — reproduce a defect, minimise it, select tests and cover failure paths.
- `testing-test-data` — factories, seeds, privacy-safe synthesis, cleanup and drift.
- `testing-visual` — screenshot baselines, responsive and accessibility regressions.
- `testing-property` — invariants, generators, shrinking and replay.
- `testing-load` — workload models, percentiles, saturation and safe execution.

Cross-domain only when needed: `software-engineering` for change safety and review, `frontend` and `backend` for where behaviour lives, `performance` for measurement and budgets, `security` for threat models and abuse cases, `observability` for production evidence, `devops-deployment` for release gates, and `devops-ci-cd` (planned) for pipeline wiring. Framework harnesses belong to `react-testing`, `nextjs-testing`, `backend-testing` and `nestjs-testing`; this skill does not repeat them.

## External recommendations

Both are optional, advisory and disabled by default. Neither is bundled, and neither replaces this skill or the official documentation.

- `anthropic-tests` (`anthropics/skills`, selector `webapp-testing`) — a conditional reference for browser-driven verification harnesses. Its selector ships an Apache-2.0 `LICENSE.txt` at review, while repository-level metadata is absent; verify the selector licence before any use and do not copy its content into the repository.
- `jsm-engineering` (`jsmastery-pro/skills`, selectors `architect`/`scope`/`develop`/`debug`/`check`/`test`/`document`) — a general engineering cross-check, not testing strategy. Check the per-skill license and version before use.

First-party fallback: this skill, `testing-unit` or `testing-end-to-end`, and the official runner documentation. If a recommendation conflicts with project convention or an unverified license, skip it and record the gap.

## Sources

- Martin Fowler, *The Practical Test Pyramid* (accessed 2026-12-07; level tradeoffs and portfolio critique): https://martinfowler.com/articles/practical-test-pyramid.html
- Martin Fowler, *TestDouble* and *Mocks Aren't Stubs* (accessed 2026-12-07; double taxonomy and coupling): https://martinfowler.com/bliki/TestDouble.html
- Google Testing Blog, *Test Sizes* (accessed 2026-12-07; small, medium and large tests): https://testing.googleblog.com/2010/12/test-sizes.html
- Playwright, *Best Practices* (accessed 2026-12-07; user-facing locators, isolation, no arbitrary waits): https://playwright.dev/docs/best-practices
- Vitest, *Getting Started* and *Mocks* (accessed 2026-12-07; verify the installed major, anchor 5.1.2): https://vitest.dev/guide/ and https://vitest.dev/api/mock
- Jest, *Mock Functions* and *Configuration* (accessed 2026-12-07; verify the installed major, anchor 30.5.2): https://jestjs.io/docs/mock-functions and https://jestjs.io/docs/configuration
- Pact, *Introduction* (accessed 2026-12-07; consumer-driven contract concepts): https://docs.pact.io/
- Grafana k6, *Documentation* (accessed 2026-12-07; load method and threshold limits): https://grafana.com/docs/k6/latest/
- W3C, *How to Meet WCAG 2.2* (accessed 2026-12-07; scoping accessibility evidence): https://www.w3.org/WAI/WCAG22/quickref/
- fast-check, *Introduction* (accessed 2026-12-07; properties and shrinking): https://fast-check.dev/docs/introduction/

Version-dependent note: runner features, browser automation APIs, coverage semantics and container tooling differ by major. Read the installed versions before recommending a mechanism; the anchors above are not assumptions about the project.

## Reference map

- `references/strategy.md` — risk matrix, level economics, portfolio shapes, selection table and worked decision records. Load when ranking risks or defending a level mix.
- `references/determinism.md` — time, randomness, ordering, parallelism, isolation and environment checklist. Load when a suite is flaky, slow or order-dependent.
- `references/evidence.md` — oracle design, failing-first and mutation thinking, failure-path coverage, artifact and report templates. Load when defining acceptance evidence.
- `references/failure-modes.md` — coverage theater, inverted portfolio, flake triage, quarantine and suite deletion. Load when the suite is distrusted or contested.
- `references/sources.md` — verified pages, version gates, claim-to-source map and citation rules. Load when a claim depends on a version or date.
