# Test selection and gate design

## When to load this reference

Load when deciding which tests a pull request, merge or release must run, when changed-file selection gave false confidence, or when a CI gate is too slow or too weak. It covers selection strategy and evidence, not runner installation.

## Selection is a risk decision

No selection scheme proves that an unselected test would have passed. Treat selection as a way to spend the test budget where risk is highest, then add a fallback for changes that escape the model.

| Input | Strength | Blind spot |
|---|---|---|
| Changed files | Fast, precise for edited modules | Generated files, config, schema, templates, migrations, dynamic imports |
| Dependency graph | Finds tests that import changed modules | Runtime wiring, environment, external data, non-code inputs |
| Historical failures | Finds fragile areas | Reinforces old blind spots; misses new paths |
| Ownership and risk tags | Adds critical suites regardless of diff size | Tags drift and become stale |
| Full suite | Broadest coverage | Slow and expensive; may still miss environment drift |
| Production/synthetic monitoring | Catches real user impact | After the fact, not a merge gate |

The strongest practical gate combines a fast targeted pass with a scheduled or pre-merge full run for high-risk changes.

## Changed-file selection

Runner support differs by major; verify the installed command.

| Runner | Typical selection | Notes |
|---|---|---|
| Vitest | `vitest run --changed origin/main` | Compares the working tree with a Git reference and follows the import graph |
| Vitest | `vitest run --since-last-run` | Uses recorded dependencies and modification times; works without Git |
| Jest | `jest --onlyChanged` / `jest -o` | Requires a Git/hg repository and a static dependency graph |
| Jest | `jest --findRelatedTests <files>` | Useful in pre-commit hooks for an explicit file list |
| Jest | `jest --changedSince=<ref>` | Compares against a branch or commit |
| Playwright | Project/name filters | Selects configured projects and test titles, not a dependency graph |

Changed-file selection assumes a static import graph. It misses dynamic imports, generated code, configuration, templates, SQL migrations, CSS, schema files, feature flags and environment variables. A green selected run is not a green full run.

## Dependency-aware selection

- Build or use the repository's dependency graph from the changed source files to the tests that load them.
- Include non-code inputs: schema, migrations, config, fixtures, snapshots, templates, translations and build tooling.
- Treat shared packages as high fan-out: a change in a common utility may affect every consumer.
- Treat generated clients and types as inputs to both source and tests.
- If the graph cannot see a runtime edge, add a risk tag or a smoke test for that boundary.
- Rebuild the graph when the build system or module resolution changes; a stale graph silently selects nothing.

## Risk-based selection

Add suites even when the diff is small if the change touches:

| Area | Why it is high risk | Minimum gate |
|---|---|---|
| Authentication / authorization | A small predicate change can open or close access | Auth unit + integration denial suite |
| Tenant or data isolation | Cross-tenant leakage is severe and hard to detect | Integration + contract + explicit negative cases |
| Payments, billing, ledger | Numeric or idempotency bugs corrupt money | Unit + integration + property/matrix |
| Migrations and schema | Data loss or downtime | Migration test on a production-like snapshot |
| Shared libraries and design system | Broad fan-out | Consumer tests + visual/component suite |
| Serialization and public contracts | Consumers break silently | Contract tests + compatibility suite |
| Configuration and feature flags | Behavior changes without a code diff | Smoke + relevant integration suite |
| Build, CI and container image | Everything can change at once | Full suite or a broad smoke gate |

Tags and ownership are only useful if they are maintained. Review them when a new critical path is added.

## Gate design

A practical gate has layers:

1. **Pre-commit / local:** focused file, type check, lint and fast unit tests for the edited area.
2. **Pull request:** dependency-selected tests, risk-tagged suites and a smoke test for the changed surface.
3. **Pre-merge:** full suite when selection is uncertain, when shared infrastructure changed, or on a schedule.
4. **Post-deploy:** synthetic checks and a smoke journey on the real environment.
5. **Periodic:** full suite, mutation diagnostics and flake review to catch drift.

Every layer should state what it does not cover. A required check that silently selects zero tests is worse than no check because it looks green.

## Guardrails against false confidence

- **Fail closed:** if selection cannot determine affected tests, run the full suite or fail the check.
- **Zero-selection check:** fail when a code change selects no tests but the dependency graph is expected to have consumers.
- **Mandatory suites:** require auth, migration, contract or visual suites by path or tag, independent of changed-file selection.
- **Full-suite fallback:** trigger it for lockfile, build config, schema, shared package and CI changes.
- **Selection report:** print the selected files and the reason; store it as a CI artifact.
- **Periodic full run:** compare selected versus full results to find selection gaps.
- **Flake budget:** a quarantined test must not silently disappear from the gate; it needs an owner and expiry.

## Legacy or low-tooling repositories

Without a dependency graph or reliable CI:

- start with a manual risk map: critical modules, their consumers and the suites that cover them;
- run the full suite on a schedule and before release;
- use path-based rules (directory to suite) as a coarse but explicit gate;
- add tags to critical tests before adding automation;
- record which suites were run manually and by whom;
- automate incrementally, starting with the highest-fan-out modules.

A manual, documented gate is better than an automated gate that skips the broken path.

## Measuring selection quality

| Metric | Question | Action |
|---|---|---|
| Escaped defects | Did a regression pass the gate? | Add the missing test and a selection rule |
| Selected-to-full ratio | How much time is saved? | Tune rules; do not trade away critical suites |
| Zero-selection rate | How often does a code change select nothing? | Fail closed or add path rules |
| Flake rate | Are selected tests trustworthy? | Fix or quarantine with an owner |
| Suite duration | Is the gate still fast enough to use? | Split layers, parallelize, prune duplicates |
| Quarantine age | Are disabled tests forgotten? | Expiry and tracking issue |

Do not optimize the ratio at the expense of escaped defects. The purpose of selection is faster feedback, not fewer tests.

## Sources

- Vitest, *Running Only Affected Tests* (v5.1.2; `--changed` versus `--since-last-run`, caveats; checked 2026-12-07): https://vitest.dev/guide/recipes/affected-tests.html
- Vitest, *Command Line Interface* (v5.1.2; filters, `--changed`, `--lastFailed`; checked 2026-12-07): https://vitest.dev/guide/cli.html
- Jest, *CLI Options* (30.5; `--onlyChanged`, `--findRelatedTests`, `--changedSince`; checked 2026-12-07): https://jestjs.io/docs/cli
- Martin Fowler, *Test Pyramid* (test levels and suite shape; checked 2026-12-07): https://martinfowler.com/bliki/TestPyramid.html
- Google Testing Blog, *Test Sizes* (small/medium/large; checked 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
