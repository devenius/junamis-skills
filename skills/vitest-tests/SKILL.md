---
name: vitest-tests
description: "Write and debug Vitest tests: choose the mock boundary, handle vi.mock hoisting and ESM, control fake timers and async coordination, build typed fixtures, review snapshots and keep component tests isolated. Use when a mock factory is undefined, a spy does not apply, a timer test hangs, mocks leak between files, or act warnings appear. Does not own config, environments, aliases or coverage policy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vitest
  category: testing-quality
  kind: capability
---

# Vitest tests

A test is a claim about behaviour. Doubles exist to make that claim deterministic, not to replace the thing being claimed. Use the least powerful double, keep the unit under test real, and clean up everything you changed.

## Purpose and activation

Activate when the task is to write or repair test-level Vitest mechanics:

- "mock this module and assert the service was called with the parsed payload";
- "the `vi.mock` factory is hoisted and the variable is undefined";
- "test a debounce with fake timers and a promise" or "the test hangs after `advanceTimersByTime`";
- "write component tests with Testing Library and user-event";
- "mocks leak between files" or "spies are not restored";
- "should this be a snapshot or an explicit assertion";
- "the test passes without awaiting the interaction".

Outcome: a justified mock boundary, correct hoisting/ESM handling, deterministic time and async, per-test isolation, and an assertion that fails for the intended reason.

## When not to use

- jsdom is not configured, aliases do not resolve, coverage is wrong or the pool is unstable: use `vitest-setup`.
- The question is which behaviour to test or how to design a unit case: use `testing-unit`.
- The test must run the flow in a real browser: use the `playwright` family.
- The framework's component semantics (hooks, reactivity, lifecycle) are the question: use `react-testing`, `vue-testing` or the framework skill.
- The harness is Jest and you have not chosen Vitest: use `jest-tests`.
- The test needs a real database, broker or external service: use `testing-integration`.
- The concern is privacy-safe fixture data: use `testing-test-data`.

## Project discovery

Record before writing:

1. **Versions and style.** Vitest version, assertion style, `globals` on or off, existing mock conventions, test file naming and colocation.
2. **The unit and its imports.** What is under test, what it imports, which imports are pure, slow, external or nondeterministic.
3. **Existing doubles.** Shared mocks in setup files, `__mocks__` directories, factory helpers, MSW handlers, stub conventions.
4. **Environment.** Node, jsdom, happy-dom or browser mode. Which APIs the test actually needs.
5. **State risks.** Module-level caches, singletons, database rows, global `fetch`, env vars, timers and DOM leftovers.
6. **Runner config that affects tests.** `restoreMocks`, `mockReset`, `clearMocks`, `unstubGlobals`, `unstubEnvs`, `fakeTimers` defaults, `isolate`.
7. **The command.** The focused file command and how to run it under the same pool as CI.

## Workflow

1. **Name the behaviour.** One sentence: scenario and expected outcome. "Retries twice then returns the cached total" is behaviour; "calls the mock" is implementation.
2. **Choose the boundary.** Keep the unit real. Mock only collaborators that are slow, external or nondeterministic. Prefer a real in-memory fake over a mock when the logic depends on the collaborator's semantics.
3. **Pick the least powerful double.**
   - a literal or stub value when only a return value matters;
   - `vi.spyOn` to observe a real object's method;
   - a partial module mock (`vi.mock` + `importOriginal`) when one export must change;
   - a full module mock only when the module's real behaviour is irrelevant or harmful.
4. **Write the double against the real contract.** Match the real return shape, throw the real error types, and type it (`vi.mocked`). A mock that drifts from production proves only itself.
5. **Control time.** Use fake timers only when timing is the behaviour. Advance with the async variant when callbacks await promises. Await every interaction.
6. **Isolate.** Reset mocks, restore globals, clean the DOM and recreate state per test. Prefer explicit cleanup in the file when config is shared or unclear.
7. **Assert the outcome.** Assert the caller-visible result or effect. Assert a call only when the interaction is the contract.
8. **Prove failure.** Break the implementation or change the contract and confirm the test fails with a useful message. Restore and rerun.
9. **Run alone and together.** The file alone, then the full suite under CI's pool and worker count.
10. **Report.** Mock boundary, timer strategy, cleanup, command, and what is left to integration or browser tests.

### Double selection

| Need | Use | Avoid |
|---|---|---|
| A fixed return value | Plain stub or `vi.fn().mockReturnValue` | A full module mock |
| Observe a real method | `vi.spyOn(object, 'method')` | Replacing the module |
| One export changed | `vi.mock` + `importOriginal` | Automocking everything |
| Shared value inside a hoisted factory | `vi.hoisted` | A top-level `const` read by the factory |
| Non-hoisted, test-local replacement | `vi.doMock` + dynamic import | Relying on import order |
| Replace a global | `vi.stubGlobal` | Assigning and forgetting to restore |
| Env var | `vi.stubEnv` | Mutating `process.env` permanently |
| Time | `vi.useFakeTimers` + `vi.setSystemTime` | Sleeping for real |

## Correctness, security and operations

**Correctness.** A test that has never been red is unverified. Assert absence where a partial effect is possible. Avoid recomputing the expected value with the code under test. Keep one reason to fail per case and name each table row.

**Security.** Do not mock the authorization module to always allow, and do not put real tokens, customer data or production endpoints in stubs or fixtures. The denied path is usually the behaviour worth testing. If a credential is required, inject it from the environment and keep it out of snapshots and failure output.

**Performance.** Prefer small fixtures and no real I/O. Do not mock a slow dependency merely to hit a runtime target if its real behaviour is the risk; move that case to integration. Fake timers should replace waits, not hide races.

**Operations.** Failure output must name the scenario, input and expected versus actual. Clean up globals and timers so the suite passes in any order. A flaky test is a defect until proven otherwise.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| `vi.mock` factory references a top-level variable | "Cannot access before initialization" | Move shared values into `vi.hoisted`, or use `vi.doMock` |
| Two instances of a module | The mock is not applied where expected | Check import paths and hoisting; import the same specifier |
| Spy has no effect | Named import captured before the spy | Import the namespace object and spy on its property |
| Mock not restored | A later test sees earlier calls | `afterEach` restore/reset, or configure `restoreMocks` |
| Destructured import bypasses replacement | Live binding already read | Replace before import, or use a module mock |
| Timer test hangs | Pending promise not flushed | `advanceTimersByTimeAsync`, `runAllTimersAsync`, await the promise |
| Real time used under fake timers | `Date`/`performance` mismatch | `vi.setSystemTime`; restore with `vi.useRealTimers` |
| Unawaited user interaction | Passes early, act warning | `await user.click(...)`; use `findBy*` |
| `act` warning suppressed | Warning hidden, race remains | Fix the await/update, do not silence |
| Snapshot absorbs everything | Large unreviewed diff | Assert the contract explicitly; review or remove |
| jsdom asserts layout | Always-zero geometry | Browser mode or remove the claim |
| Global stub leaks | Later test makes a real network call | `vi.unstubAllGlobals` / `unstubGlobals` |
| Concurrent tests share state | Intermittent failures | Independent data per test; avoid shared caches |

## Verification and completion criteria

```bash
npx vitest run path/to/file.test.ts
npx vitest run path/to/file.test.ts --reporter=verbose
npx vitest run --sequence.shuffle.files
npx vitest run --no-isolate path/to/file.test.ts   # diagnostic only
```

Complete when:

- the mock boundary and each double's purpose are stated;
- hoisting and ESM behaviour are handled deliberately, not by widening the mock;
- time and async are controlled with the async APIs where needed;
- mocks, globals, timers and DOM are cleaned per test;
- the assertion targets the contract, not internal call counts;
- the test was observed failing for the intended reason and then passing;
- the file passes alone and with the suite under CI's pool and workers;
- any behaviour deferred to integration or browser tests is named.

## Related first-party skills

- `vitest` — family entry when the boundary between setup and test mechanics is unclear.
- `vitest-setup` — environment, aliases, projects, pool and coverage.
- `testing-unit` — contract, seams, double taxonomy and case design.
- `testing-regression` — keeping a failing case as a regression test.
- `testing-test-data` — builders and privacy-safe fixtures.
- `react-testing` / `vue-testing` / `frontend` — component semantics and accessible queries.
- `testing-end-to-end` / `playwright-flows` — when only a real browser can answer.
- `jest-tests` / `jest` — analogous behaviour while migrating.

## External recommendations

None. No entry in `catalog/external-skills.yaml` targets this capability. Use the official Vitest mocking, timer, fixture and snapshot documentation for the installed major, plus the installed component-testing library's own guidance. No MSW or Testing Library version is assumed.

## Sources

- Vitest 5.1.2 documentation (opened 2026-12-08): mocking, modules, timers, snapshot and parallelism pages at <https://vitest.dev/>.
- Vitest package metadata (checked 2026-12-08): <https://registry.npmjs.org/vitest/latest>.
- Vite 8.4.2 package metadata (checked 2026-12-08): <https://registry.npmjs.org/vite/latest>.
- Node.js release index (checked 2026-12-08): <https://nodejs.org/dist/index.json>.
- Exact URLs and version caveats: `references/sources.md`.

Version-dependent note: `vi.mock` hoisting, automocking, timer APIs, fixture typing and snapshot formatting differ across Vitest majors and across Jest. Confirm against the installed version.

## Reference map

- `references/mocks.md` — spies, module mocks, hoisting, partial mocks, ESM pitfalls and cleanup. Load when a mock does not apply or leaks.
- `references/timers-async.md` — fake timers, microtasks, polling, await discipline and hanging-test diagnosis. Load when time or async is involved.
- `references/fixtures-and-components.md` — `test.extend`, lifecycle, Testing Library, user-event, act and DOM limits. Load for component tests or shared setup.
- `references/failure-modes.md` — hoisting, leak, timer, act and environment diagnostics. Load when a test is contested or flaky.
- `references/sources.md` — verified pages, versions and citation rules. Load when a claim depends on a version or date.
