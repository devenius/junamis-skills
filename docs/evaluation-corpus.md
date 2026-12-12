# L2 evaluation corpus

Twelve disposable, synthetic engineering tasks with frozen rubrics and deterministic acceptance checks. The L2 layer compares model answers under controlled conditions; it is not part of `pnpm check`.

## Corpus

| ID | Task | Main domains |
|---|---|---|
| EQ-T01 | Tenant-safe Next.js checkout | Next.js, React, Prisma, authz, cache |
| EQ-T02 | Prisma/PostgreSQL double-entry ledger | transactions, idempotency, indexes |
| EQ-T03 | Redis OM/Search product catalog | Redis Query Engine, cache |
| EQ-T04 | Medusa-style inventory and webhook | reservations, compensation, replay |
| EQ-T05 | Sessions, RBAC and ownership | cookies, CSRF, IDOR, throttling |
| EQ-T06 | Hardened container image | non-root, read-only, secrets, SBOM |
| EQ-T07 | Netdata alerts and runbook | exposure, retention, hysteresis |
| EQ-T08 | Repository governance | CODEOWNERS, workflows, hooks |
| EQ-T09 | Single-host production and DR | exposure, backups, restore, rollback |
| EQ-T10 | Test and security pipeline | contract, property, SBOM, workflow |
| EQ-T11 | Accessible React data table | semantics, keyboard, announcements |
| EQ-T12 | Linux disk-pressure incident | diagnosis, allowlist, dry-run, recovery |

Several tasks are documented reductions: SQLite stands in for PostgreSQL in some fixtures, Medusa-style and NestJS-style concerns replace full frameworks, and services that are unavailable on the host are stubs. Each reduction is stated in the task's `PROVENANCE.md`.

## Layout

```
scripts/fixtures/evaluations/l2/
  tasks/<id>/          answerer-visible workspace
  harness/<id>/        private reference and broken overlays
  rubrics/<id>.yaml    frozen task rubric and check severities
  rubrics/generic.yaml R1-R6 anchors and caps
  rubrics/calibration/ calibration answers (provisional scores)
  rubrics/index.yaml   SHA-256 of every frozen rubric
  index/manifest.yaml  machine-readable fixture index
scripts/evaluation/harness/
  l2-harness.mjs       deterministic runner
  lib.mjs              context and result helpers
  checks/<id>.mjs      one check module per task
```

The answerer receives a copy of `tasks/<id>/` only. `harness/` and `checks/` are private evaluation material and are never copied into an answerer workspace.

## Running

```bash
node scripts/evaluation/harness/l2-harness.mjs --list
node scripts/evaluation/harness/l2-harness.mjs --task EQ-T12 --variant reference --expect pass
node scripts/evaluation/harness/l2-harness.mjs --task EQ-T12 --variant broken --expect fail
node scripts/evaluation/harness/l2-harness.mjs --task EQ-T02 --check T02-IDEMP --variant reference --json
```

Each run copies the workspace to a disposable directory, applies the selected overlay, runs the optional setup phase, executes the task's checks and writes results under `$TMPDIR/junamis-l2-harness-runs/` (`/tmp` by default; override with `JUNAMIS_L2_RUNS`). It never calls a model.

Check outcomes are `pass`, `fail`, `unavailable`, `timeout` or `infrastructure-error`. `unavailable` means a required tool or service is absent; it is never counted as a pass. A missing toolchain is reported, not hidden.

## Rubrics and scoring

- Generic criteria R1–R6 are in `rubrics/generic.yaml`, each with five observable anchors (0–4).
- Each task file adds 3–6 task criteria (currently 4–6) with the same five-level scale, a discriminator and required evidence.
- Each half is normalized from the 0–4 scale to 12 points: `mean / 4 × 12`. The generic half uses R1–R6; the task half uses the task criteria; the total is 24.
- Objective checks gate the score: a failed must-pass check caps at 8, a critical defect at 4, a non-critical failure at 16, and R3 ≤ 1 without a critical defect caps at 8. The lowest applicable cap wins.
- Across the twelve tasks there are 110 checks (currently 7–12 per task), each with an exact ID and severity.
- `rubrics/index.yaml` pins every rubric by SHA-256. Changing a rubric requires a new `rubric_version` and invalidates comparisons with earlier runs.

## Task qualification

A task is experiment-ready only when `qualification/<id>.yaml` records passing evidence for the reference, an independently authored implementation, an alternative implementation that keeps the public contract, four negative controls, a rejected manipulation attempt, repeatability and cleanup. The record pins the task specification, starter fixture, rubric, acceptance module and reference overlay by SHA-256; changing any of them invalidates the record until it is requalified. `generate-qualification-index.mjs --check` enforces the pins and the record contract; `--fill` pins the current revision hashes into the records before the index is regenerated.

Qualification is evidence about the evaluation harness, not about skill effectiveness. Records carry `qualified`, `blocked` or `failed`; only `qualified` makes a task experiment-ready.

## Evidence rules

- Rubrics are frozen before answers are generated.
- The evaluation protocol requires anonymized, shuffled answers; judges must never see the condition, the model identity or the supplied skill bundle. The B7 experiment implements and records this; no judge code exists in this repository.
- The protocol requires two judges from different families scoring independently, with adjudication beyond the threshold and both opinions recorded. Calibration adjudication is still pending.
- A model judge is not equivalent to executable verification: check results and rubric scores are reported separately.
- Calibration scores are provisional until two domain experts adjudicate them.
- No L2 result is `verified`; L2 evidence is `observed` at most.
- Results are stored outside this repository; only curated summaries and hashes belong here.

## Security

Fixtures are synthetic, use clearly fake credentials and contain no private application code or customer data. The harness uses a sanitized environment, disposable directories, process-group timeouts and unique Docker project names with teardown. The runner is not a sandbox and Docker access is privileged; only reviewed fixtures are executed. Destructive scenarios are confined to disposable temp directories or containers. Fixture scripts still run as host processes under the harness's timeout and temp-root controls, so this is containment by design, not an isolation boundary.

## What is and is not verified

- B2a established the workspaces, private overlays and provenance.
- B2b establishes the rubrics and executable checks: a check must pass on the reference overlay and fail on the broken overlay.
- A passing check proves only the specific behavior it asserts. It does not prove that every instruction in a related skill is correct.
- Full framework behavior, production scale, real providers and browser or screen-reader behavior are not exercised where the fixture documents a reduction.
- Some checks are controls or baseline guards rather than discriminators: `T01-BUILD`, `T01-PRICE`, `T01-SECRET`, `T02-MIGRATE-EMPTY`, `T02-NO-FLOAT`, `T02-NO-UNSAFE-RAW`, `T04-NO-DIRECT`, `T05-E2E` (strengthened where possible), `T06-BUILD`, `T09-SECRETS`, `T09-TEARDOWN`, `T10-BUG-FAIL`, `T11-TEST`, `T11-AXE`, `T11-ARIA`, `T12-SYNTAX` and `T12-SHELLCHECK` are expected to pass in both overlays, or are weak non-discriminators. They detect a broken harness, a baseline guard or a suite that cannot fail, not a better answer, and are excluded from discrimination claims. A check that unexpectedly passes in the broken overlay during a run is reported and investigated rather than counted as a win. Each task rubric's notes record the notable controls.

## Measurement tooling

`scripts/evaluation/l2/` is deterministic, model-free tooling for the experiment lifecycle:

- `freeze` canonicalizes and hashes an experiment definition;
- `randomize` produces a seeded run order and condition order;
- `blind` strips condition/model metadata, assigns neutral packet IDs, writes a `0600` private key and reports potential leaks;
- `validate-record` enforces the run-record contract;
- `ledger` reserves worst-case budget and reconciles only against measured usage;
- `analyze` performs task-level paired analysis with seeded bootstrap intervals, exact sign and Wilcoxon tests, effect size, judge agreement and per-condition ceiling reporting in JSON.

It never calls a model, holds no provider configuration and is not part of `pnpm check`'s model path. Model execution and judging remain the responsibility of the consuming evaluation project. See `scripts/evaluation/l2/README.md`.

## Change control

One owner per file during a batch. Shared files (`generic.yaml`, `index.yaml`, this document, the harness core) belong to the integration owner. Rubric changes are versioned; check IDs and severities must match the task rubric exactly.
