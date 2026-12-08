---
name: pytest-tests
description: "Write and repair pytest tests: design fixtures with the right scope, teardown and factory pattern, parametrize cases, apply and register marks, assert outcomes with pytest.raises and pytest.warns, mock only at real seams with monkeypatch, and isolate tests from shared state. Use when tests leak state, fixtures are mis-scoped, parametrization is bloated, or mocks drift from reality. Does not own configuration files, plugin setup or coverage wiring, which belong to pytest-setup."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: pytest
  category: testing-quality
  kind: capability
---

# pytest tests

A pytest test is a plain function plus the fixtures it requests. The mechanics that make a suite trustworthy are fixture scope and teardown, explicit parameter sets, marks that mean something, assertions that state the contract, and doubles that do not replace the thing being tested.

## Purpose and activation

Activate when the task is to:

- write or refactor fixtures: scope choice, `yield` teardown, `autouse`, factory fixtures, parametrized fixtures;
- parametrize a test or fixture and decide between stacked decorators, `pytest.param`, `ids` and `indirect`;
- apply `skip`, `skipif`, `xfail`, `usefixtures` or a custom marker to tests;
- assert results, exceptions and warnings with `pytest.raises`, `pytest.warns`, `pytest.approx` and `ExceptionInfo`;
- mock with `monkeypatch`, `unittest.mock` or a fake, and decide which seam is honest;
- remove isolation leaks: shared mutable fixtures, module globals, environment variables, files, clock or randomness;
- repair order-dependent or flaky tests that pass alone.

Outcome: tests that fail for the intended reason, isolated from each other, with fixtures whose lifetime is justified and doubles whose behaviour matches production.

## When not to use

- Configuration files, plugin installation, marker registration, coverage or CI invocation: use `pytest-setup`.
- Suite layout, rootdir, import mode or cross-domain selection: start with `pytest`.
- The unit contract, equivalence classes and double taxonomy in general: use `testing-unit`.
- Real database, container or transaction design: use `testing-integration`.
- Property-based invariants and shrinking: use `testing-property`.
- Factory and seed design for shared test data: use `testing-test-data`.
- Reproducing a production defect and choosing regression scope: use `testing-regression`.
- Language-level Python design (typing, async architecture): use `python`.

## Project discovery

Record before writing tests:

1. **Versions.** `python -m pytest --version` and the plugin list. pytest 9.2.0 requires Python 3.10+; anchors checked 2026-12-08 were pytest 9.2.0 and pytest-asyncio 1.5.0.
2. **Conventions.** Test file naming, class style (plain functions vs `Test` classes vs `unittest.TestCase`), assertion style, fixture location, and how existing tests build data.
3. **Fixture tree.** Existing fixtures, their scopes, whether they yield or return, autouse fixtures, and which `conftest.py` provides each.
4. **Marks.** Registered markers, `strict-markers`, default `-m` expressions, and xfail strictness.
5. **Isolation primitives.** Database/session fixtures, temp directories, env handling, clock injection, random seeds and any global state reset.
6. **Doubles.** Existing `monkeypatch` usage, `unittest.mock` patches, fakes and factories, and the seams they target.
7. **Acceptance criteria.** The focused command, expected failure reason, and the suite command CI runs.

If the installed version or a required service is unavailable, say so and plan rather than claim a result.

## Workflow

1. **Name the behaviour.** One sentence: scenario plus expected outcome. "Member discount applies once per order" is a behaviour; "calls apply()" is implementation.
2. **Choose the level.** If the risk is serialization, SQL, HTTP or framework wiring, this is integration - hand off. If the risk is pure logic, stay here.
3. **Design the fixture.** Prefer a function-scoped fixture (the default) with a `yield` teardown. Widen scope only for genuinely expensive, immutable resources. Never let a session fixture hand out mutable per-test state.
4. **Build data explicitly.** Use a factory fixture (`make_order(**overrides)`) with named defaults instead of a shared mutable object. Register created rows for teardown in the same fixture.
5. **Parametrize the input space.** Use `@pytest.mark.parametrize` for equivalence classes and boundaries, `pytest.param(..., id=..., marks=...)` for named cases, and `indirect=True` when the fixture, not the test, should interpret the parameter. Avoid a cartesian explosion: split the test or choose one axis.
6. **Mark deliberately.** `skipif` with a reason for real environment differences; `xfail(strict=True)` for a tracked upstream bug; custom markers for stable properties. A skip is unknown, not a pass.
7. **Assert the contract.** Compare to an independent literal or table. For errors use `with pytest.raises(Err, match="..."):` and assert `exc.value` fields. For warnings use `pytest.warns`. For floats use `pytest.approx` with a stated tolerance.
8. **Choose the least powerful double.** `monkeypatch` for attributes, env and cwd; a stub or fake for collaborators; `unittest.mock` only when the interaction itself is the contract. Never patch the function under test.
9. **Control the environment.** Inject the clock and ID source, set timezone and locale, use `tmp_path`, and restore env vars. `monkeypatch` restores automatically at teardown.
10. **Prove it can fail.** Break the implementation or revert the fix; run only this test; confirm the intended failure. Restore and rerun.
11. **Run and report.** Focused node IDs, then file, then suite. Record the command and summary line.

### Fixture scope reference

| Scope | Lifetime | Use for | Danger |
|---|---|---|---|
| `function` (default) | One test | Most things | Slow if setup is expensive |
| `class` | One class | Shared class setup | Cross-test state |
| `module` | One module | Expensive read-only data | Mutation leaks |
| `package` | One package | Package-level services | Hidden ordering |
| `session` | Whole run | Containers, servers, engine | Cannot depend on narrower fixtures; shared across xdist workers |

A broader-scoped fixture may request a narrower one only if the narrower one is itself at least as broad; otherwise pytest raises `ScopeMismatch`. Finalizers run LIFO: the last requested fixture tears down first.

## Correctness, security and operations

**Correctness.** A test is evidence only if it fails on a real defect. Assert observable outcomes, not internal calls. Keep one reason to fail per case and name parameters so a failure identifies its input.

**Security.** Do not put secrets or real personal data in fixtures, parameter IDs or failure output. Parameter IDs are printed in reports. When testing authorization, exercise the real policy and assert denials; do not monkeypatch an allow decision. Use `tmp_path` rather than writing into the repository.

**Operations.** Keep tests fast and deterministic. No sleeps for synchronization; no real network unless marked integration. Reset global state. Run shuffled to expose order dependence. Keep teardown exception-safe so a failed assertion still cleans up.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Shared mutable fixture | Passes alone, fails in suite | Function scope; factory fixture; copy per test |
| Scope mismatch | `ScopeMismatch` error | Invert dependency or cache in the broader fixture |
| Leaked env/global | Later tests change behaviour | `monkeypatch.setenv`; restore in teardown |
| Teardown skipped | Rows/files left after failure | One state-changing action per fixture; `yield` + finalizer |
| Mock drift | Stub shape differs from production | Constrain fakes to observed responses; add integration |
| Patching the subject | Test passes regardless of code | Patch a collaborator or inject the dependency |
| Tautological oracle | Expected value computed by the same code | Independent literal/table |
| Param explosion | Hundreds of cases, unclear failure | Split axes; use `ids`; remove irrelevant combinations |
| Flaky clock/random | Midnight, DST, generated IDs | Inject clock and generator; pin seed |
| Silent skip | Summary skips unreviewed | `-rs`; reasons; track counts |
| Order dependence | `--sw`/random order fails | Fix isolation, not ordering |
| Async fixture mismatch | Event loop error | Align fixture and test loop scopes; `pytest_asyncio.fixture` |

Report blocked work with the node ID, error, versions and what was not checked.

## Verification and completion criteria

```bash
python -m pytest -q tests/test_module.py::test_case
python -m pytest -q tests/test_module.py
python -m pytest -q
python -m pytest -q -p no:randomly          # or with pytest-randomly enabled
python -m pytest -q --lf
```

Complete when:

- each fixture's scope and teardown are justified and exception-safe;
- parameter sets cover equivalence classes and boundaries with readable IDs;
- marks are registered and every skip/xfail has a reason;
- expected values are independent of the code under test;
- doubles target real seams and the intended failure was observed;
- env, clock, randomness and module state are controlled;
- focused and full runs are recorded, or the unrun parts are named;
- no secret or real personal data appears in fixtures or output.

## Related first-party skills

Load only what the task needs.

- `pytest` - family entry for layout, discovery and cross-domain selection.
- `pytest-setup` - config files, plugins, markers registration, coverage, async plugin and CI.
- `python` - language features used by fixtures and tests (typing, context managers, async).
- `testing-unit` - contract, seams and the least powerful double.
- `testing-integration` - when the test must reach a real database, broker or server.
- `testing-property` - when examples are insufficient and an invariant exists.
- `testing-test-data` - factories, builders and privacy-safe fixture data.
- `testing-regression` - when the test reproduces a reported defect.
- `testing-load` - when the suite is used to measure performance.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to pytest tests. Use the official pytest documentation and first-party guidance. No external skill content is installed, copied or bundled.

## Sources

- pytest, *How to use fixtures* (checked 2026-12-08; pytest 9.2.0): https://docs.pytest.org/en/stable/how-to/fixtures.html
- pytest, *How to parametrize fixtures and test functions* (checked 2026-12-08): https://docs.pytest.org/en/stable/how-to/parametrize.html
- pytest, *How to mark test functions with attributes* (checked 2026-12-08): https://docs.pytest.org/en/stable/how-to/mark.html
- pytest, *How to monkeypatch/mock modules and environments* (checked 2026-12-08): https://docs.pytest.org/en/stable/how-to/monkeypatch.html
- pytest, *How to write and report assertions in tests* (checked 2026-12-08): https://docs.pytest.org/en/stable/how-to/assert.html
- pytest-asyncio documentation (checked 2026-12-08; 1.5.0): https://pytest-asyncio.readthedocs.io/en/stable/

Version caveat: fixture behaviour, `xfail_strict`, async fixture handling and `pytest.raises` messages differ by version. Verify against the installed pytest and pytest-asyncio.

## Reference map

- `references/fixtures.md` - scope decision table, yield/finalizer patterns, factories, autouse, parametrized fixtures and async fixtures. Load when designing or debugging fixtures.
- `references/parametrize-and-marks.md` - parametrization forms, IDs, indirect, stacking, mark semantics and skip/xfail policy. Load when cases or marks grow.
- `references/mocking-and-isolation.md` - monkeypatch API, mock versus fake, seam selection, and isolation recipes for env, files, clock, randomness and globals. Load when tests leak or doubles drift.
- `references/failure-modes.md` - fixture, ordering, mocking and async failures with symptoms and recovery. Load when a test is flaky or misleading.
- `references/sources.md` - versions, URLs, check dates and citation rules. Load when a claim depends on a version or date.
