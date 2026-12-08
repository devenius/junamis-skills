---
name: playwright-operations
description: "Operate a Playwright suite: configure trace, screenshot and video capture, publish and merge reports, shard across CI runners, set retry and timeout policy, debug with UI mode and the trace viewer, classify flakes from evidence, and retain artifacts safely. Use when a suite is slow or flaky, when sharded reports are unreadable, when CI failures need triage, or when artifacts may contain secrets. Does not own harness/auth configuration or locator technique."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: playwright
  category: testing-quality
  kind: capability
---

# Playwright operations: evidence, CI and flake control

A Playwright suite becomes an operational system the moment it runs in CI. The questions change from "does this test work?" to "when it fails, can we explain it, and does the run finish in time, without leaking data?" Retries and higher timeouts answer none of those. Evidence, correct sharding and honest classification do.

## Purpose and activation

Activate when the task is to:

- capture traces, screenshots or video on failure and open them;
- publish an HTML report or machine-readable results from CI;
- shard a suite across runners and merge the reports;
- set retry, timeout, annotation and quarantine policy;
- debug a test with UI mode, the Inspector or the trace viewer;
- classify a flaky test from evidence instead of guesswork;
- reduce artifact size, retention or secret exposure.

Outcome: an artifact policy, a CI execution shape, a triage method with a classification, and a quarantine or fix decision with an owner.

## When not to use

- Locator, waiting, assertion or network-stub technique: use `playwright-flows`.
- Projects, browser matrix, fixtures, auth state, workers as configuration: use `playwright-setup` (worker sizing is shared; this skill owns the operational consequences).
- Which journeys to automate or the overall test portfolio: use `testing-end-to-end` / `testing`.
- Application slowness under load: use `testing-load` or `performance`.
- Pipeline topology, runner provisioning or artifact storage product: use `devops-deployment` / `devops-ci-cd`.
- Server-side error correlation: use `observability`.

## Project discovery

Record before changing the run:

1. **Versions.** Playwright major (`npx playwright --version`), Node.js, browser versions, CI image.
2. **Config.** `trace`, `screenshot`, `video`, `reporter`, `outputDir`, `retries`, `workers`, `timeout`, `expect.timeout`, `use.actionTimeout`, `use.navigationTimeout`.
3. **CI shape.** Jobs, shards, artifact upload/retention, concurrency, cache for browsers and dependencies.
4. **History.** Recent failures, flake rate, quarantined tests, mean and worst runtime.
5. **Data sensitivity.** Whether tests touch real accounts, PII, payments or internal URLs.
6. **App capacity.** Whether the environment can sustain the worker count.

A trace from a real failure is worth more than any amount of reading the config.

## Workflow

1. **Reproduce with evidence.** Run the failing test with a trace, repeatedly if needed, close to the CI environment. Record the exact command and artifact path.
2. **Read the trace before changing code.** See the triage section.
3. **Classify.** Assign one primary category and a confidence. Distinguish a test defect (wait, locator, state) from a product race the test correctly exposed.
4. **Fix at the right layer.** Change the test only if the test is wrong. If the app is at fault, report the product bug with the trace.
5. **Tune operations.** Set capture policy, workers, shards and retries so failures are diagnosable without excessive cost. Make reports merge.
6. **Verify.** Repeat the test, then run the affected suite in parallel. Confirm the artifact appears on failure and stays minimal on success.
7. **Report.** Classification, evidence, fix or quarantine owner, artifact location, retention/privacy decision and residual risk. Never claim stability from one green run.

## Artifact configuration

| Artifact | Typical modes | Cost | Use |
|---|---|---|---|
| Trace | `off`, `on`, `retain-on-failure`, `on-first-retry`, `on-all-retries`, `retain-on-first-failure` | Medium to high | Primary debugging evidence |
| Screenshot | `off`, `on`, `only-on-failure` | Medium | Quick visual context |
| Video | `off`, `on`, `retain-on-failure`, `on-first-retry`, plus expanded modes | High | Narrative, rarely beats a trace |
| HTML report | Always available | Low to medium | Human review |
| JSON/JUnit | Always available | Low | CI integration |
| Blob | For sharded runs | Medium | Merge across shards |

Recommend failure-focused capture (`retain-on-failure` or `on-first-retry`) for large suites. Always-on traces and video exhaust disk and artifact quotas and slow runs. Mode names change by version: confirm them for the installed major. Newer versions also accept an object form for trace with snapshot options (DOM, aria, screen); check the installed docs.

## Reports and sharding

- Local: `list` or `line`; `html` for review (`npx playwright show-report`).
- CI: `junit` or `json` for the pipeline, `html` for humans, `blob` when sharding.
- Sharded run: each shard uses the blob reporter, uploads its blobs, and a merge job runs `npx playwright merge-reports --reporter=html ./blob-report`.
- `--shard=<index>/<total>` splits tests; distribution is by file/test, so uneven durations are normal. Use timing data if the imbalance hurts.
- Without a merge step, sharding produces several partial reports nobody reads.
- Keep the report and the raw artifacts distinguishable; do not upload a multi-hundred-megabyte trace set as "the report".

## Parallelism and retries

- `workers` is bounded by CPU, memory, app capacity and database connections. More workers can *reduce* reliability when the app is the bottleneck.
- `fullyParallel` changes scheduling within files; measure before enabling everywhere.
- `retries` locally versus CI: retries capture evidence but hide defects. `on-first-retry` traces pair naturally with retries.
- A retried pass is a flaky result. Fail on flaky tests if the policy is to treat them as defects, and record the first failure.
- `retryStrategy: 'isolated'` (newer versions) runs retries at the end to reduce interference; confirm availability.

## Timeouts

| Timeout | Scope | Common mistake |
|---|---|---|
| `timeout` | Whole test | Raised to hide a slow app |
| `test.setTimeout` | One test | Used to mask a missing wait |
| `expect.timeout` | Assertions | Confused with action timeout |
| `actionTimeout` | Each action | Too short on a slow CI |
| `navigationTimeout` | Navigations | Too short for a cold server |

Distinguish a slow product, a slow environment and a missing wait before raising any of them.

## Annotations and quarantine

`test.skip`, `test.fixme`, `test.slow`, `test.fail`, tags and `forbidOnly` are policy tools. `test.only` must be blocked in CI with `forbidOnly`. `test.fixme` and `test.skip` are not fixes.

A quarantine record needs an owner, an issue link, a reason, an expiry and the trace. An unowned skip rots. Confirm the current annotation signatures in the installed version: 1.65 changed how descriptions are recorded.

## Debugging

- `npx playwright test --ui` for interactive runs, watch mode, time travel and the locator picker.
- `npx playwright test --debug` or `PWDEBUG=1` for the Inspector with `page.pause()`.
- `--headed` to watch a single test.
- `npx playwright show-trace trace.zip` or open the HTML report.
- `codegen` for exploration only; never commit generated selectors.
- `test.step` and `console`/`pageerror` listeners make traces readable.
- `--repeat-each=N` to reproduce flake; `--shuffle` (newer versions) to expose order dependence.

## Trace reading order

1. Timeline: last successful action, then the failing one.
2. Before/after DOM at the failing action.
3. Network log around the failure.
4. Console and page errors.
5. Source and call log.
6. Whether the app was still working or the test was already wrong.

The final screenshot alone rarely explains the failure.

## Flake taxonomy

| Category | Signature | Fix layer |
|---|---|---|
| Product race | Stale UI after a state change | Product bug with trace |
| Test race | Wrong wait/locator | `playwright-flows` |
| Shared state/data | Passes alone, fails together | `playwright-setup` |
| Auth expiry | Login redirect mid-test | `playwright-setup` |
| Environment/network | CI only, dependency slow | Ops/`observability` |
| Third party | External flake | Isolate or policy |
| Animation | Intercepted click | Flow fix |
| Time/timezone | Near midnight or another locale | Clock/zone |
| Resource exhaustion | Browser crash, OOM | Workers/shards |
| Infrastructure | Version or binary mismatch | CI image |

## Artifact hygiene

Traces, video, screenshots and HTML reports can contain cookies, tokens, personal data and internal hostnames. Use synthetic accounts, redact where possible, restrict access, set short retention, and never upload production sessions. State files are credentials, not artifacts. See `security-secrets`.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Retries hide a race | Green CI, recurring failure | Trace, classify, fix |
| No trace in CI | `trace: 'off'` | Enable failure-focused capture |
| Always-on artifacts | Disk/quota exhaustion | Modes and retention |
| Partial sharded reports | No merge step | Blob plus `merge-reports` |
| Too many workers | Timeouts misread as bugs | Lower and measure |
| Secrets uploaded | Cookies in traces | Redact, restrict, rotate |
| Quarantine rot | Old skipped tests | Owner and expiry |
| `test.only` committed | Focused run | `forbidOnly` in CI |
| "CI flakiness" blamed | No comparison | Browser, fonts, timezone, locale |
| Destructive retry | Double side effects | Idempotency or no retry |

Stop and report a blocker when artifacts cannot be collected or the failure cannot be reproduced. Do not declare a flake fixed without repeated evidence.

## Verification and completion criteria

- The failing test runs with a trace and the trace is opened.
- The artifact appears on failure and is absent or minimal on success.
- A sharded run produces one merged, readable report.
- Retry/timeout policy is explicit and justified, not an accident.
- A repeat run (for example `--repeat-each=10`) supports the classification.
- Artifacts are inspected for secrets before upload.

Complete when the failure has a category, evidence, an owner-facing decision (fix or quarantine) and a retention/access rule, and none of it rests on a single green rerun.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `playwright` | Broad request or unclear child | Family routing |
| `playwright-setup` | Config, projects, auth, isolation, workers | Harness |
| `playwright-flows` | A trace identifies a locator/wait/network fix | Test body |
| `testing-end-to-end` | Journey set and deterministic state | Strategy |
| `testing` | Flake policy and portfolio cost | Test strategy |
| `observability` | Correlate a browser failure with server logs/traces | Server-side evidence |
| `devops-deployment` / `devops-ci-cd` | Runner topology and artifact storage | CI platform |
| `security` / `security-secrets` | Artifact redaction and retention | Secret handling |

## External recommendations

None. Use the official Playwright trace, reporter, sharding, retry and debugging documentation for the installed major. No CI vendor or artifact service is assumed.

## Sources

- Playwright, *Trace viewer* (checked 2026-12-08): https://playwright.dev/docs/trace-viewer
- Playwright, *Reporters* (checked 2026-12-08): https://playwright.dev/docs/test-reporters
- Playwright, *Sharding* (checked 2026-12-08): https://playwright.dev/docs/test-sharding
- Playwright, *Retries* (checked 2026-12-08): https://playwright.dev/docs/test-retries
- Playwright, *Timeouts* (checked 2026-12-08): https://playwright.dev/docs/test-timeouts
- Playwright, *Annotations* (checked 2026-12-08): https://playwright.dev/docs/test-annotations
- Playwright, *UI mode* (checked 2026-12-08): https://playwright.dev/docs/test-ui-mode
- Playwright, *Debugging tests* (checked 2026-12-08): https://playwright.dev/docs/debug
- Playwright, *Parallelism and locks* (checked 2026-12-08): https://playwright.dev/docs/test-parallel
- Playwright, *Best practices* (checked 2026-12-08): https://playwright.dev/docs/best-practices
- Playwright, *Release notes* (1.65 behavior; checked 2026-12-08): https://playwright.dev/docs/release-notes
- `@playwright/test` 1.65.2, npm registry (checked 2026-12-08): https://registry.npmjs.org/@playwright/test/latest
- Node.js 26.14.0 LTS "Lithium", release index (checked 2026-12-08): https://nodejs.org/dist/index.json

Version caveat: trace modes, reporter options, retry strategy and video modes change by major. Confirm against the installed version.

## Reference map

| File | Load when |
|---|---|
| [Artifacts](references/artifacts.md) | Trace/screenshot/video modes, contents, cost and retention |
| [CI and sharding](references/ci-sharding.md) | Workers, shards, blob merge, browser install and report publishing |
| [Triage and policy](references/triage-policy.md) | Trace reading, flake taxonomy, retries, timeouts, annotations, quarantine |
| [Failure modes](references/failure-modes.md) | Artifact, parallelism, timeout and misclassification diagnostics |
| [Sources](references/sources.md) | Checking a version, date or official claim before citing it |
