---
name: jest-tests
description: "Write and debug Jest tests: choose matchers with honest oracles, mock modules and functions safely (jest.mock hoisting, spies, manual mocks, lifecycle), control async and fake timers without hangs, manage fixtures and lifecycle isolation, review snapshots, and test in-process integration boundaries. Use for mock, timer, async, snapshot or open-handle problems. Does not own transforms, ESM config or coverage policy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: jest
  category: testing-quality
  kind: capability
---

# Jest tests

A Jest test earns trust by failing for the right reason. Most false confidence comes from mocks that replace the thing under test, timers that never advance, or assertions inside one-shot callbacks. Keep the subject real, make time and async deterministic, and prove the test can go red.

## Purpose and activation

Activate when the task is to:

- write tests that mock a collaborator and assert the outcome;
- fix `jest.mock` hoisting, factory scope or manual-mock problems;
- choose and assert matchers for a value, error, call or snapshot;
- test retry/backoff/timeout behaviour with fake timers;
- debug a test that times out though the promise resolves, or an open handle after the suite;
- set up/tear down fixtures without leaking state;
- test an in-process integration boundary (HTTP handler, database transaction);
- review or repair a snapshot corpus.

Outcome: a justified mock boundary, deterministic async and time, isolated fixtures, honest assertions and a command that proves the test.

## When not to use

- The failure is a transform, ESM, resolution or environment problem: use `jest-setup`.
- The question is the overall suite strategy or level mix: use `testing`.
- The task is choosing the unit boundary or test design: use `testing-unit`.
- The test is a React component's user interaction: use `react-testing` (with this skill for Jest mechanics).
- The test needs a real browser: use `cypress` or `playwright`.
- The integration needs real containers/queues: use `testing-integration` for provisioning.

## Project discovery

1. **Jest major and Node version** (30.x current, 30.5.2 checked 2026-12-08; Node 26.14.0). Timer and mock behaviour differ by major.
2. **Module system** of the file and its imports (CJS or ESM); `jest.mock` hoisting does not apply to ESM.
3. **Setup files** and mock cleanup config (`clearMocks`, `resetMocks`, `restoreMocks`, `resetModules`).
4. **Existing mocks**: `__mocks__` locations, manual mocks, shared factories.
5. **Timers and I/O** in the module under test: `setTimeout`, intervals, `Date.now`, network, database.
6. **Test layout and commands**: focused and full commands, `--runInBand` usage.

## Workflow

1. **State the contract.** What caller-visible behaviour must hold? Name the oracle.
2. **Choose the boundary.** Keep the subject real; mock only external, slow or nondeterministic collaborators. Prefer a faithful fake over a call recorder.
3. **Implement the double.** Spy on an existing object, partially mock a module, or fully mock an entirely external one. Keep the mocked shape faithful.
4. **Control time and async.** `await` every interaction; use fake timers only when time is part of the behaviour; advance and flush in the right order.
5. **Isolate.** Restore mocks and globals, reset modules if singletons leak, and give each test its own data.
6. **Assert behaviour.** Check the result and contract-relevant side effects; assert calls only when the call *is* the contract.
7. **Prove failure.** Break the implementation or the mock and confirm the intended failure, then restore.
8. **Run.** The file alone, with `--runInBand`, and in the full suite. Report what was deferred to integration or E2E.

### Matcher choice

| Need | Matcher |
|---|---|
| Exact value | `toBe` (primitives, identity) |
| Structural equality | `toEqual` / `toStrictEqual` |
| Partial object | `toMatchObject` |
| Error | `toThrow(ErrorType)` or `rejects.toThrow` |
| Async success/failure | `resolves` / `rejects` |
| Calls | `toHaveBeenCalledWith`, `toHaveBeenCalledTimes` |
| Snapshot | `toMatchSnapshot`, `toMatchInlineSnapshot` |

Prefer the assertion that expresses the contract, not the one that is easiest to satisfy.

### Mock kinds

- `jest.fn()`: a standalone double with `mockReturnValue`, `mockResolvedValue`, `mockImplementationOnce`.
- `jest.spyOn(obj, 'method')`: wraps a real method; can be restored.
- `jest.mock('mod')` / `jest.mock('mod', factory)`: module mock, hoisted above imports in CJS.
- `jest.requireActual('mod')`: the real module for a partial mock.
- `jest.doMock` / `jest.dontMock`: non-hoisted control.
- Manual `__mocks__`: adjacent to the module or in the root for `node_modules`.

Factory scope: a reference to an out-of-scope variable must be prefixed `mock` (`mockUser`) or the factory throws at initialisation.

### Lifecycle and cleanup

| Config | Equivalent | Effect |
|---|---|---|
| `clearMocks` | `clearAllMocks` | clears calls/results, keeps implementation |
| `resetMocks` | `resetAllMocks` | removes implementations too |
| `restoreMocks` | `restoreAllMocks` | restores spies to originals |
| `resetModules` | `resetModules()` per test | fresh module registry |

Know which is on. A shared mock implementation leaking into a later test is a common false pass.

## Correctness, security and operations

**Correctness.** Assert the observable outcome. Rejections need `await expect(p).rejects...` or `expect.assertions(n)`, or they pass without exercising the path. A test that would pass against a plausible bug is decoration.

**Security.** Never put real tokens, production endpoints or customer data in mocks, fixtures or snapshots. Do not automock authorization to allow-all: the denial path is the behaviour under test.

**Operations.** Watch open handles, unhandled rejections and suite runtime. `done` callbacks that never fire turn failures into timeouts. Keep snapshots small enough to review.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Factory scope error | "The module factory of jest.mock() is not allowed to reference any out-of-scope variables" | Prefix with `mock` or restructure |
| Mock not applied | Real module used | Mock before import; check ESM (use `unstable_mockModule`) |
| Manual mock ignored | Wrong `__mocks__` location | Adjacent for user modules, root for `node_modules` |
| Leaked implementation | Later test sees earlier mock | `restoreMocks`/`resetMocks` or explicit cleanup |
| Timer hang | `runAllTimers` loops | `runOnlyPendingTimers`, `advanceTimersByTime`, bounded loops |
| Microtasks not flushed | Assertion runs before promise continuation | `await Promise.resolve()` or `await` the chain |
| `done` misuse | Called twice / never / mixed with promise | Use a returned promise or `done`, never both |
| Missing rejection assertion | Test passes without rejecting | `rejects` matcher or `expect.assertions` |
| Snapshot absorbs a bug | Large diff auto-approved | Assert the contract; review every diff |
| Shared `beforeAll` data | Passes alone, fails together | Per-test data and cleanup |
| `test.concurrent` shares state | Intermittent | Isolate mocks/modules/rows or drop concurrency |
| Open handle | `--detectOpenHandles` reports it | Close pools/servers in `afterAll`; unref timers |

## Verification and completion criteria

- `npx jest <file> -t "<name>" --runInBand` for the focused case.
- The file, then the full suite; `--detectOpenHandles` when it hangs.
- A deliberate break observed to fail the intended assertion, then restored.
- `--randomize` or repeated runs to expose order dependence.

Complete when:

- the mock boundary is justified and the subject stays real;
- async and timers are deterministic and flushed correctly;
- mocks, modules and data are isolated per test;
- the test fails for the intended reason (proven);
- the command and anything deferred to integration/E2E are reported.

## Related first-party skills

- `jest` (family) and `jest-setup` (sibling) — routing and harness configuration.
- `testing-unit` / `testing-integration` / `testing-regression` / `testing-test-data` — design, real boundaries, regression scope and fixtures.
- `react-testing` and framework component skills — component behaviour and queries.
- `vitest-tests` (peer) — analogous mechanics when migrating.
- `javascript` / `typescript` — module and type semantics.

## External recommendations

None. No verified Jest entry exists in `catalog/external-skills.yaml`. Use the official Jest docs for the installed major and your component-testing library's guidance. No mocking or fixture package is assumed. First-party fallback: this skill plus `testing-unit`.

## Sources

- Jest, *Mock Functions* (opened 2026-12-08; docs 30.5): https://jestjs.io/docs/mock-functions
- Jest, *Manual Mocks*: https://jestjs.io/docs/manual-mocks
- Jest, *The Jest Object*: https://jestjs.io/docs/jest-object
- Jest, *Asynchronous Code*: https://jestjs.io/docs/asynchronous
- Jest, *Timer Mocks*: https://jestjs.io/docs/timer-mocks
- Jest, *Snapshot Testing*: https://jestjs.io/docs/snapshot-testing
- Jest, *Troubleshooting*: https://jestjs.io/docs/troubleshooting
- Testing Library: https://testing-library.com/docs/
- Jest releases: https://github.com/jestjs/jest/releases

Version note: timer implementations, mock APIs and snapshot formatting change across majors. Confirm the installed Jest version.

## Reference map

- `references/mocks.md` — hoisting, factory scope, manual and partial mocks, module registry, lifecycle. Load when mocking.
- `references/async-and-timers.md` — promises, `done`, `resolves`/`rejects`, modern versus legacy timers, flushing. Load for hangs and time-dependent tests.
- `references/snapshots.md` — snapshot types, property matchers, review and update policy. Load when creating or auditing snapshots.
- `references/fixtures-and-integration.md` — lifecycle, isolation, in-process HTTP/database tests, cleanup. Load for shared state and integration in Jest.
- `references/sources.md` — versions, opened pages and claim map. Load when a claim depends on version or date.
