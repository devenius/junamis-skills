# Failure modes

## Mocking

| Symptom | Cause | Fix |
|---|---|---|
| "Cannot access 'x' before initialization" in a factory | Hoisted `vi.mock` reads a top-level variable | `vi.hoisted`, or `vi.doMock` |
| Mock has no effect | Different specifier or module instance | Import and mock the same path |
| Mock has no effect on an internal call | Same-module calls bypass module mocks | Dependency injection or refactor |
| Spy does not record | Named import captured before the spy | Namespace import + `vi.spyOn`, or module mock |
| Spy misses early calls | Calls happened during import | Spy before the module executes, or accept the limit |
| Later test sees earlier calls | No reset/restore | `afterEach` cleanup or config options |
| Automock returns undefined everywhere | Deep automock replaced methods | Factory with only the needed exports |
| `vi.mock(..., { spy: true })` changes other tests | Shared externalized module instance | Scope the mock; restore; isolate |

## Timers and async

| Symptom | Cause | Fix |
|---|---|---|
| Test hangs | Pending promise never flushed | Async timer API + await |
| `runAllTimers` never finishes | Interval reschedules forever | `runOnlyPendingTimers` or advance by time |
| Date assertions fail | Fake timers changed `Date`, or system time not set | `vi.setSystemTime`; restore |
| Passes without awaiting | Assertion runs before update | Await interaction; use `findBy*` |
| Act warning | Update outside act or unawaited interaction | Fix the await; do not suppress |
| Random order failures | Shared state between concurrent tests | Independent data per test |

## Fixtures and components

| Symptom | Cause | Fix |
|---|---|---|
| Fixture teardown never runs | `use()` not awaited or test crashed before it | Await `use`; keep teardown after it |
| DOM grows across tests | Cleanup not registered | Explicit `cleanup()` |
| Query finds stale element | Previous render not cleaned | Cleanup between tests |
| Layout assertion always passes/zero | jsdom has no layout | Browser mode or remove |
| Snapshot diff is huge | Whole-tree snapshot | Assert the contract explicitly |
| Snapshot updated blindly | `-u` without review | Revert; review each change |
| Test passes with `--no-isolate` only | Shared module state | Remove the state; do not disable isolation |

## Diagnosis order

1. Does the file pass alone? If not, debug the test.
2. Does it pass with `--no-isolate`? If yes, find shared state; that is the bug.
3. Does it pass with real timers? If yes, fix time control.
4. Does it pass with fewer workers? Then investigate resource sharing, not assertions.
5. Is the failure a resolution error? Stop and route to `vitest-setup`.

## Reporting blocked work

If the behaviour needs a real browser API, a service or a native module the environment cannot provide, say so. Propose browser mode, Playwright or an integration test. Do not fake the answer and do not claim the test passed when it was skipped or retried to green.
