# Failure modes

Load this when a test is flaky, order-dependent, misleading or hard to attribute.

## Fixtures

| Symptom | Cause | Recovery |
|---|---|---|
| `ScopeMismatch` | Broader fixture requests a narrower one | Invert the dependency; store in the broader fixture |
| `fixture not found` | conftest not visible, typo, or wrong package | Check directory ancestry; `--trace-config` |
| Teardown error masks test error | Failing cleanup after a failing test | Make teardown exception-safe; report both |
| State leaks between tests | Shared mutable fixture or module global | Function scope; factory; reset in teardown |
| Slow suite | Session work repeated at function scope, or the reverse | Measure with `--durations`; widen only immutable expensive setup |
| Fixture runs twice | Parametrized fixture cached one instance at a time | Accept it or restructure the parameter axis |
| autouse side effects | Hidden work in every test | Remove autouse; make the dependency explicit |

## Isolation and ordering

- Passes alone, fails in suite: find the leaked state (global, env, file, DB row,
  cache). Reproduce with `--sw` or a reversed selection.
- Passes serially, fails with xdist: fixed ports, shared DB, per-worker temp
  paths, or session state assumed global.
- Depends on wall clock: inject the clock; pin timezone.
- Depends on dict/ set iteration order: sort before asserting.
- Depends on locale: set it explicitly in a fixture.

## Mocks

| Symptom | Cause | Recovery |
|---|---|---|
| Test passes while code is broken | Patched the subject or asserted a mock's own return | Patch a collaborator; assert observable outcome |
| Breaks on every refactor | Asserting internal call order/counts | Assert contract interactions only |
| Stub drifts from production | Hand-written shape | Constrain to observed responses; add a contract/integration test |
| `AttributeError` on patch target | Wrong import location | Patch where looked up |
| Mock accepts any call | No `autospec`, no assertion | `autospec=True`; assert arguments |
| Real IO in a "unit" test | No seam | Introduce a parameter/port; move to integration |

## Assertions

- No assertion: a smoke test that cannot fail. Add a concrete expected value.
- Tautology: expected computed with the code under test. Use a literal/table.
- Over-specified: whole-object equality or exact message text on a value that
  will legitimately change. Assert the contract.
- `pytest.raises` too broad: catches `Exception` and passes on an unrelated bug.
  Use the exact type and `match`.
- Float equality: use `pytest.approx` with a stated tolerance.
- Warning assertions: `pytest.warns(None)` is removed; use `recwarn` or
  `warnings.catch_warnings`.

## Async

- `async def functions are not natively supported`: pytest-asyncio is not active
  or the marker is missing in strict mode.
- `pytest.fixture` on an async fixture in strict mode: use
  `pytest_asyncio.fixture`; pytest-asyncio 2.0 treats it as a usage error.
- `Future attached to a different loop`: fixture and test loop scopes differ.
- Hangs: blocking call inside an async test, or a loop that is never closed.

## Reporting

A blocked or unverified test must say so: node ID, command, error, versions, and
what was inspected. Never claim a test passed when it was skipped, xfailed or
not run.
