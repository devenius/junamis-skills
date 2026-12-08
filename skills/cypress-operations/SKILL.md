---
name: cypress-operations
description: "Run Cypress reliably in CI: choose headless versus interactive modes, configure parallelization and load balancing, control screenshots and videos, set retries and quarantine policy, and diagnose flaky specs from artifacts. Use when a Cypress pipeline is slow, flaky or expensive, or when artifact retention and secrets exposure need review. Does not teach writing specs, selectors or intercepts."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cypress
  category: testing-quality
  kind: capability
---

# Cypress operations

A Cypress suite in CI is a distributed system: browsers, machines, a video encoder and an orchestrator. Most "flaky Cypress" reports are really isolation, artifact or parallelism problems. Measure first, then change one operational knob at a time.

## Purpose and activation

Activate when the task is to:

- wire `cypress run` into a CI provider and decide headless versus interactive;
- parallelize across machines, group runs by browser or spec context, or reduce CI cost;
- configure screenshots, videos, compression and retention;
- set retries, detect flake, and quarantine or fix flaky specs;
- diagnose a failure from artifacts when you cannot reproduce it locally;
- review whether artifacts or environment variables leak secrets.

Outcome: a documented CI command, a parallelization and artifact policy, a flake policy with owners, and evidence for what changed.

## When not to use

- The task is writing or fixing a spec's commands, selectors or intercepts: use `cypress-flows`.
- The task is initial setup, testing-type choice or tool selection: use `cypress`.
- The task is generic pipeline topology (caching, job graphs, deployment gates): use `devops-ci-cd`.
- The task is a production incident: use incident response, not test operations.
- The request is to raise retries until CI is green: that hides a defect; use the flake process instead.

## Project discovery

1. **Version and config.** Cypress major (16.x current, 16.5.0 checked 2026-12-08); read `retries`, `video`, `videoCompression`, `screenshotOnRunFailure`, `screenshotsFolder`, `videosFolder`, `trashAssetsBeforeRuns` from the resolved config, not memory.
2. **CI provider and jobs.** The exact `cypress run` command, browser flags, machine count, container image and cache.
3. **Recording and parallelization.** Is Cypress Cloud (`--record --key`, `--parallel`) used? Is `--group` used? What is the Run Completion Delay? Or is this a free sharding-by-spec-glob setup?
4. **Artifacts.** What is uploaded, where, for how long, and who can read it. Are videos on for every run or only failures?
5. **Flake history.** Which specs fail intermittently, at what rate, on which browser, and whether they pass on retry.
6. **Secrets.** What the job injects, and whether anything lands in videos, screenshots, logs or the Command Log.
7. **Budget.** Current wall-clock time, cost per run, and the target.

## Workflow

1. **Establish the failing evidence.** Take one flaky spec and a recent failing run. Read the video/screenshot and the error before proposing changes.
2. **Classify the cause:** test creates its own flake (timing/order), environment (data, network), parallelization (spec imbalance), or artifact/secret issue. Do not tune CI for a test bug.
3. **Make the smallest change.** Fix the test first; only then adjust retries, sharding or artifacts.
4. **Decide headless versus interactive.** CI is headless (`cypress run`). Interactive (`cypress open`) is for local debugging only; do not put it in a pipeline.
5. **Configure parallelization with the right model.** File-based distribution, balanced by duration, requires `--record` and `--parallel` (Cypress Cloud) or an external spec split. Record grouping and CI build ID.
6. **Set artifact policy.** Videos only where they help, compression on, retention bounded, upload on failure at minimum.
7. **Set flake policy.** Retries as triage, not a fix. Every quarantined spec gets an owner, reason and expiry.
8. **Verify.** Compare wall-clock, flake rate and artifact size before and after. State what was not measured.

### Headless versus interactive

| Mode | Command | Use |
|---|---|---|
| Headless | `cypress run` | CI, scripts, deterministic runs |
| Headed | `cypress run --headed` | Reproduce a CI failure with a visible browser |
| Interactive | `cypress open` | Local authoring, time travel, Command Log |
| Headless open | `cypress open --headless` | Agent-driven debugging without stealing focus |

Interactive mode is not reproducible automation; never gate a merge on it.

### Parallelization model

- Cypress Cloud parallelization distributes whole spec files by estimated duration; specs of similar length balance best.
- It needs `--record` and a record key, and `--parallel`.
- `--group <name>` labels runs and can combine browsers or spec contexts into one run.
- Machines are linked by a CI build ID derived from provider environment variables (for example `GITHUB_RUN_ID`, `CIRCLE_WORKFLOW_ID`, `BUILD_NUMBER`); override with `--ci-build-id`.
- The Run Completion Delay (default 60 seconds) keeps a run open after the last known machine; the Run Completion API can end it early.
- Without Cloud, split specs across jobs yourself (for example by a glob or an index modulo job count) and never assume balancing.

### Artifact policy

- Screenshots on failure are on by default (`screenshotOnRunFailure: true`); videos default off (`video: false`) in current Cypress and should be enabled deliberately.
- `trashAssetsBeforeRuns` clears the artifact folders at the start of `cypress run`; know that it wipes the whole folder.
- Mask sensitive input, keep artifacts short, and restrict access. Artifacts are a data-retention decision, not just storage.
- Upload artifacts even on failure, and link them from the CI summary.

### A CI command shape

```
cypress run \
  --browser chrome \
  --record --key "$CYPRESS_RECORD_KEY" \
  --parallel --group "chrome-e2e" \
  --ci-build-id "$CI_BUILD_ID"
```

Every flag is deliberate: the browser is pinned, recording enables parallelization, the group labels the run, and the build ID links machines. Without Cloud, drop `--record/--parallel` and split specs across jobs yourself. Keep this command in one place (a package script) so local, CI and docs cannot drift.

### Flake handling

- Reproduce with the same browser, spec and seed.
- Fix timing with retry-ability, not longer timeouts; fix order dependence with isolation, not `testIsolation: false`.
- Use retries (`{ runMode, openMode }`) to gather evidence; count retried passes as flake, not success.
- Quarantine only with an owner, a reason, a link to the failing run and an expiry date.
- Track flake rate per spec so you can delete or fix the worst offenders.

## Correctness, security and operations

**Correctness.** Operational changes must not turn a real failure green. A retry that passes is still a flake. Verify that the same spec fails for the same reason on a clean run.

**Security.** Videos, screenshots, the Command Log and console output can capture credentials, tokens and personal data. Use environment variables, mask typing, avoid production, and set retention. Do not print secrets in CI logs.

**Operations.** Pin the Cypress and browser versions in CI. Cache the binary install, not the app build. Keep one canonical command so local and CI agree. Watch cost: more machines and longer retention both scale spend.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Retry-to-green | CI passes only after retries | Log the first failure; fix or quarantine with an owner |
| Imbalanced shards | One machine runs far longer | Split large specs; rely on duration-based balancing |
| Parallel run never completes | Run stays open after last spec | Check Run Completion Delay / expected groups / CI build ID |
| Artifact missing | No video/screenshot on failure | Check `video`, `screenshotOnRunFailure`, upload step, retention |
| Huge artifacts | Storage/cost spikes | Compression on, videos on failure only, shorter retention |
| Secret in artifact | Credential visible in video/log | Rotate, remove, mask, restrict retention |
| Works locally, fails CI | Different browser, viewport, data or Node | Match versions; read the artifact; reproduce headed |
| Wrong config in CI | CLI/env overrides differ | Print resolved config in CI; one canonical command |

## Verification and completion criteria

- The exact CI command and its resolved config (retries, video, parallel, group).
- Before/after wall-clock, flake rate and artifact size, from real runs.
- A failing run linked with its artifacts, and a passing run of the same spec.
- Quarantine list with owners and expiry.
- Confirmation that no secret appears in artifacts or logs.

Complete when the operational change is measurable, the flake policy is explicit, artifacts are bounded and safe, and anything not measured is reported as unmeasured.

## Related first-party skills

- `cypress` (family) and `cypress-flows` (sibling) — setup and spec authoring.
- `devops-ci-cd` / `devops-deployment` — pipeline topology, caching and release gates.
- `testing` / `testing-end-to-end` — what evidence the suite should provide and whether E2E is worth the cost.
- `playwright-operations` (peer) — parallelization and artifact concepts in the other tool.

## External recommendations

None. No verified Cypress entry exists in `catalog/external-skills.yaml`. Use official Cypress CI and Cloud documentation for the installed version. First-party fallback: this skill plus `devops-ci-cd`.

## Sources

- Cypress, *Parallelization* (opened 2026-12-08): https://docs.cypress.io/cloud/features/smart-orchestration/parallelization
- Cypress, *Configuration* (opened 2026-12-08; Cypress 16.5.0): https://docs.cypress.io/app/references/configuration
- Cypress, *Screenshots and videos* (2026-12-08): https://docs.cypress.io/app/guides/screenshots-and-videos
- Cypress, *Test retries* (2026-12-08): https://docs.cypress.io/app/guides/test-retries
- Cypress, *Continuous Integration overview* (2026-12-08): https://docs.cypress.io/app/continuous-integration/overview
- Cypress, *Changelog* (16.5.0, 2026-12-01): https://docs.cypress.io/app/references/changelog
- Node.js, *Releases* (Node 26.14.0 LTS, 2026-12-08): https://nodejs.org/en/download/releases

Version note: defaults for `video`, retries and browser support change by major; confirm the installed version.

## Reference map

- `references/ci-and-parallelization.md` — CI command shape, Cloud versus manual sharding, grouping and build IDs. Load when wiring or speeding up a pipeline.
- `references/artifacts.md` — screenshots, videos, compression, retention, secret exposure. Load when configuring or auditing artifacts.
- `references/flake-and-isolation.md` — flake classification, retries, quarantine and isolation repair. Load when specs are intermittent.
- `references/failure-modes.md` — CI/artifact/parallel symptoms and recovery. Load when a pipeline misbehaves.
- `references/sources.md` — versions, opened pages and claim map. Load when a claim depends on version or date.
