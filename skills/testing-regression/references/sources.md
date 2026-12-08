# Regression-testing sources and version gates

## When to load this reference

Load when a claim depends on a runner flag, snapshot behavior, test-selection feature or mutation-tool option, or when recording the evidence for a regression report. Use it to separate stable principles from version-specific behavior and to cite the exact source date.

## What is stable and what is versioned

| Stable across tools and majors | Version-dependent |
|---|---|
| A regression needs a red observation before the fix | The command that selects changed tests |
| Lower test levels are cheaper when they can expose the defect | Which test levels the runner can express |
| A minimal reproduction reveals the missed boundary | Snapshot storage paths and diff thresholds |
| An assertion must be able to fail for a plausible bug | Update-mode flags and CI snapshot defaults |
| Selection can miss non-code inputs | Whether the dependency graph includes dynamic imports |
| Quarantined tests need an owner and expiry | Retry, shard and filter syntax |
| Unsafe reproduction is never acceptable | Sandbox and environment tooling |

Do not turn a stable principle into a version-specific command without checking the installed tool. Do not dismiss a principle because a tool lacks a convenient flag.

## Runner and CI claims

| Claim | Source | Gate |
|---|---|---|
| Vitest can select tests affected by a Git reference with `--changed` | Vitest, *Running Only Affected Tests* | Confirmed on v5.1.2 docs; verify installed major |
| Vitest can select tests from recorded dependencies with `--since-last-run` | Vitest, *Running Only Affected Tests* | Requires the runner's cache and dependency recording |
| `--changed` follows static imports and misses dynamic imports | Vitest, *Running Only Affected Tests*; Jest CLI notes | Re-verify for the installed major |
| Jest `--onlyChanged` requires a Git/hg repository and a static graph | Jest, *CLI Options* 30.5 | Verify the installed Jest major |
| Jest `--findRelatedTests` takes an explicit source-file list | Jest, *CLI Options* 30.5 | Useful for a known diff set, not a whole-repo gate |
| Playwright snapshots are browser- and platform-specific | Playwright, *Visual comparisons* | Verify browser/project configuration |
| `--update-snapshots` rewrites references | Playwright, *Visual comparisons* | Never run automatically in CI |
| Test sizes are a cost/feedback trade-off | Google Testing Blog, *Test Sizes* | Vocabulary and economics; not a hard rule |

## Mutation and assertion claims

| Claim | Source | Gate |
|---|---|---|
| Mutation testing changes production code and checks whether tests fail | Stryker, *What is mutation testing?* | Tool-specific; run only on the configured scope |
| A surviving mutant suggests an assertion or coverage gap | Stryker, *What is mutation testing?* | Equivalent mutants are noise; review before acting |
| Coverage does not prove assertion strength | Stryker, *What is mutation testing?* | Use fault injection or mutation as a diagnostic |
| PIT is a JVM mutation-testing option | PIT Mutation Testing | Verify the project's build tool and version |
| Mock-heavy tests can prove only the mock | Fowler, *Mocks Aren't Stubs* | Check the boundary under test |

## Flake and determinism claims

| Claim | Source | Gate |
|---|---|---|
| Non-deterministic tests destroy the value of a regression suite | Fowler, *Eradicating Non-Determinism in Tests* | Stable principle |
| Isolation, async, remote services, time and resource leaks are common causes | Fowler, *Eradicating Non-Determinism in Tests* | Use as a triage checklist |
| A retry can hide the first failure and its seed | Fowler (quarantine discussion) plus runner behavior | Capture first failure before retry |
| Random order can expose shared state | Runner shuffle options | Verify the runner's seed and shuffle flags |

## Evidence ledger

Record for each regression claim:

- the source URL and access date;
- the installed tool and version;
- the command actually run;
- the revision and environment;
- the observed failure and pass;
- what the source does not cover.

Example entry:

> Claim: `vitest run --changed origin/main` selects tests that import changed files.
> Source: Vitest, *Running Only Affected Tests*, accessed 2026-12-07.
> Installed: Vitest 5.1.2 (from the lockfile).
> Limit: static import graph only; a dynamic import or config change may be missed.

## Citation rules

- Cite the official documentation first; do not cite a blog when the official page states the behavior.
- Include the version or edition and the access date for anything that can change.
- Mark a claim as unverified when the installed version or environment was not checked.
- Do not claim a test, selection run or mutation run was executed unless it was.
- Do not use a benchmark number, coverage percentage or mutation score from a source as a target for the project.
- Distinguish vocabulary sources (ISTQB, ISO/IEC/IEEE 29119) from behavioral sources (runner docs, tool docs).
- When a plan or older document cites a dead link, replace it with a working official source and note the substitution.

## Source freshness

Re-check before relying on:

- runner changed-file, filter and shard behavior when the major changes;
- snapshot defaults and update flags when the runner or browser changes;
- mutation-tool config and supported languages;
- CI provider impacted-test features;
- accessibility criteria when a regression is accessibility-related.

A stale command is worse than a documented manual step because it looks authoritative.

## Sources

- ISTQB, *Regression Testing* glossary entry (vocabulary only; checked 2026-12-07): https://istqb-glossary.page/regression-testing
- Martin Fowler, *Eradicating Non-Determinism in Tests* (2011-04-14; checked 2026-12-07): https://martinfowler.com/articles/nonDeterminism.html
- Martin Fowler, *Reproducible Build* (2010-11-30; checked 2026-12-07): https://martinfowler.com/bliki/ReproducibleBuild.html
- Martin Fowler, *Test Pyramid* (checked 2026-12-07): https://martinfowler.com/bliki/TestPyramid.html
- Martin Fowler, *Mocks Aren't Stubs* (checked 2026-12-07): https://martinfowler.com/articles/mocksArentStubs.html
- Google Testing Blog, *Test Sizes* (checked 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- Vitest, *Command Line Interface* (v5.1.2; checked 2026-12-07): https://vitest.dev/guide/cli.html
- Vitest, *Running Only Affected Tests* (v5.1.2; checked 2026-12-07): https://vitest.dev/guide/recipes/affected-tests.html
- Vitest, *Snapshot Testing* (v5.1.2; checked 2026-12-07): https://vitest.dev/guide/snapshot.html
- Jest, *CLI Options* (30.5; checked 2026-12-07): https://jestjs.io/docs/cli
- Stryker Mutator, *What is mutation testing?* (checked 2026-12-07): https://stryker-mutator.io/docs/
- PIT Mutation Testing (checked 2026-12-07): https://pitest.org/
- Playwright, *Visual comparisons* (1.65.2; checked 2026-12-07): https://playwright.dev/docs/test-snapshots
- W3C WAI, *How to Meet WCAG 2.2* (accessibility-related regressions only; checked 2026-12-07): https://www.w3.org/WAI/WCAG22/quickref/
