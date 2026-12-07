# Migration evidence

A migration decision needs evidence about the path, not just the destination. This reference defines the evidence pack that supports `viable`, `viable-with-conditions`, `not-viable` or `unknown`.

## Evidence pack

| Area | Evidence required |
|---|---|
| Current and target | Exact versions, declared constraints, lockfile resolution and the platform |
| Support status | Dated vendor or community policy for both ends of the move |
| Upgrade path | Required intermediate versions and the official sequence |
| Breaking changes | Each relevant change mapped to affected code, configuration or dependency |
| Prerequisites | Runtime, package manager, build tools, operating system, database and services |
| Dependency compatibility | Direct and transitive dependencies that must move first or block the target |
| Automation | Official codemods, migration commands or schemas, and their version |
| Test evidence | Baseline result, post-change result, coverage of affected areas, known gaps |
| Data and schema | Migration, backfill, compatibility window, backup and restore |
| Rollout | Order of deployment, feature flags, canary, freeze window |
| Rollback | Version and lockfile revert, schema compatibility, trigger and owner |
| Observability | Metrics, logs, alerts and the signal that proves success or regression |
| Performance | Measured effect or an explicit statement that it was not measured |
| Open questions | Each one with an owner and what would resolve it |

An evidence pack with a blank area is not complete. Mark the blank `not assessed` and lower the verdict accordingly.

## Establish the path

1. Read the official upgrade guide for the exact source and target versions. A guide for a different major is not evidence for this move.
2. List required intermediate majors or minors. Many ecosystems require stepping through a bridge release before the final target.
3. Record the supported upgrade tool and its version. Do not assume a codemod covers every breaking change.
4. Identify changes that require a two-phase deployment: schema additions, dual writes, API versioning, client upgrades.
5. Note changes that cannot be rolled back after they run, such as an irreversible data migration or a one-way file-format conversion.
6. Check the target's platform support: operating system, architecture, container base image and database version.

## Breaking changes and deprecations

- Search the changelog and migration guide for the exact version range, including patch releases if the project is far behind.
- Distinguish **deprecated** (still works, removal planned), **removed** (no longer available) and **changed default** (works differently without an error).
- Map each change to the project: search for the symbol, configuration key, CLI flag, import path or file format it affects.
- Record `not affected` with the search evidence, not as an assumption.
- Treat deprecation warnings in the build or test output as evidence; capture the warning and the version that introduced it.
- Do not rely on a release announcement alone. The migration guide and the source at the release tag are stronger evidence for exact behavior.

## Dependency compatibility

- Identify direct dependencies that pin the runtime or framework below the target.
- Check transitive dependencies that may not yet support the target, especially native modules, ORM adapters, auth libraries and build plugins.
- Record whether a dependency must be upgraded before, with, or after the runtime.
- Distinguish "no release supports the target" from "a prerelease supports it" from "a fork supports it".
- Do not update dependencies during assessment. Produce the required order for the migration owner.

## Test evidence

- Capture the baseline before proposing a change: the project's own test, lint, type-check and build commands, with results.
- Identify which tests cover the code paths affected by breaking changes. If coverage is absent, say so; do not treat a green suite as proof for an untested area.
- Prefer a production build and a production-like environment for the migration rehearsal.
- Record the exact commit, lockfile and environment for the baseline and the trial.
- A trial upgrade belongs on a branch or in an isolated environment, with approval. Never upgrade production to gather evidence.
- Record failures with the command and output. A failed trial is evidence, not a reason to hide the attempt.

## Data and schema

- Identify schema, index, encoding or file-format changes between versions.
- Decide whether the old and new application versions must run concurrently. If so, the schema must be compatible with both.
- Plan backup, restore and verification before any irreversible change.
- For a backfill, record batch size, throttling, idempotency and resume behavior.
- State the rollback limit: the point after which reverting the application no longer restores the previous state.
- Route detailed schema work to `database-migrations`; this pack records the compatibility constraint and the evidence gap.

## Rollout and rollback

- Define the order: dependency, schema, application, configuration, clients, then cleanup.
- Use a canary or staged rollout where the platform supports it. Define the success signal and the abort threshold.
- Keep the previous version and lockfile available. Record the exact revert command or pipeline action.
- Confirm that configuration and secrets for both versions can coexist without exposing values.
- Name the owner of the go/no-go decision and the change-freeze constraints.
- If rollback is impossible, say so explicitly and require a higher approval bar before starting.

## Observability

- Name the metrics, logs, traces and alerts that would reveal a regression: error rate, latency, saturation, queue depth, auth failures, database errors.
- Confirm the dashboards exist before the change, not after.
- Record the baseline window and the comparison window.
- Do not add production instrumentation as part of the assessment; propose it as a prerequisite.

## Performance

Compatibility and performance are separate claims. If the target version is expected to change startup time, memory, throughput or bundle size, require a measurement on a representative workload. Otherwise write `not measured` and do not imply neutrality. Route measurement to `performance` and budgets to `performance-budgets`.

## Verdict labels

| Verdict | Meaning |
|---|---|
| `viable` | The path is supported, prerequisites are met, breaking changes are mapped and test evidence covers the affected areas |
| `viable-with-conditions` | The path is possible but depends on named prerequisites, test gaps, sequencing or owner decisions |
| `not-viable` | A required component has no supported path, or a constraint cannot be met |
| `unknown` | A support source, environment or critical evidence is unavailable |

State what would change the verdict. A `not-viable` caused by a missing dependency release may become viable when that release ships; an `unknown` caused by no access may become clear with staging access.

## Evidence template

```markdown
# Migration evidence: <component> <current> -> <target>

Checked: <YYYY-MM-DD>
Verdict: <viable | viable-with-conditions | not-viable | unknown>

## Path
- Source and target:
- Required intermediate versions:
- Official guide and date:
- Upgrade tool and version:

## Breaking changes
| Change | Type | Affected area | Evidence | Action |
|---|---|---|---|---|

## Prerequisites
| Prerequisite | Current | Required | Status | Evidence |
|---|---|---|---|---|

## Dependencies
| Dependency | Current | Required for target | Blocking? | Evidence |
|---|---|---|---|---|

## Tests
- Baseline command and result:
- Trial command and result:
- Coverage gaps:

## Data and schema
- Change:
- Compatibility window:
- Backup and restore:
- Rollback limit:

## Rollout and rollback
- Order:
- Canary and abort threshold:
- Revert action:
- Owner:

## Observability
- Signals:
- Baseline window:

## Performance
- Measured:
- Not measured:

## Open questions
| Question | Owner | Resolution |
|---|---|---|
```

## Safety rules

- Do not install, upgrade or switch anything in the assessment environment without approval.
- Do not run a migration against production to test it.
- Do not read or print secret values while checking configuration compatibility.
- Do not claim a test, benchmark or staging run that did not happen.
- Do not present a vendor announcement as proof that this project's code paths are unaffected.
- If evidence is missing, lower the verdict and name the gap; do not fill it with confidence.
