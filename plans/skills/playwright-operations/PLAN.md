---
id: playwright-operations
status: planned
kind: capability
category: testing-quality
family: playwright
title: "traces, screenshots, CI parallelism and flaky test diagnosis"
updated: 2026-12-07
---

# `playwright-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Running a Playwright suite as an operational system: capturing traces, screenshots and video; publishing reports; sharding and parallelism in CI; retry and timeout policy; and diagnosing flaky tests from evidence rather than guesswork. This capability owns artifact configuration, CI execution shape, failure triage and quarantine policy. It does not own harness/auth configuration (`playwright-setup`), locator/assertion technique (`playwright-flows`), journey selection, or the application race that a flake may reveal.

## Activation boundary

- Positive: "collect a trace on failure and publish the HTML report from CI."
- Positive: "the suite takes 45 minutes; shard it across runners without losing reports."
- Positive: "a test fails twice a week with `Target closed` and passes on retry; find the cause."
- Positive: "decide retry, timeout and quarantine policy for our Playwright suite."
- Positive: "artifacts contain session cookies; make them safe to upload."
- Negative: "the locator matches two buttons" — route to `playwright-flows`.
- Negative: "set up projects and storage state" — route to `playwright-setup`.
- Negative: "why is the app slow under load?" — route to `testing-load`/`performance`.
- Negative: "which tests should we write?" — route to `testing`/`testing-end-to-end`.

## Topics to author

- Trace configuration: `trace: 'off' | 'on' | 'retain-on-failure' | 'on-first-retry' | 'retain-on-first-failure' | 'all'` semantics for the installed version; the runtime and storage cost of always-on traces. Recommend failure-focused capture for large suites.
- Trace contents: actions, before/after snapshots, DOM snapshots, network log, console, source and call log. How to read the timeline, inspect the DOM at a step, and correlate a failed action with a network response.
- Screenshots and video: `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`/`'on-first-retry'`, full-page versus viewport, and the storage/retention tradeoff. Video is often less useful than a trace and much larger.
- Reporters: list/line/dot for local, HTML for humans, JSON/JUnit for CI, blob for sharded runs. `merge-reports` to combine shards; where artifacts and attachments land; opening a report from CI.
- CI parallelism: `workers` versus CPU/memory, `--shard` with a stable distribution, `fullyParallel`, project-level splitting and the cost of browser installs. Explain why more workers can reduce reliability when the app or database is the bottleneck.
- Retry policy: `retries` locally versus CI, what a retry hides, `retries` interaction with `trace: on-first-retry`, and the rule that a flaky pass is a defect to triage, not a success.
- Timeouts: global `timeout`, per-test `test.setTimeout`, `expect.timeout`, action timeout and navigation timeout. Distinguish a slow product, a slow environment and a missing wait.
- Annotations and focus: `test.skip`, `test.fixme`, `test.slow`, `test.fail`, `test.only` (blocked by `forbidOnly` in CI), tags and `grep`. Quarantine with an owner, issue and expiry.
- Debugging tools: `--debug`, `PWDEBUG`, Inspector, `--headed`, `--ui` mode, `codegen` for exploration only, `test.step` for readable traces, and `console`/`pageerror` capture.
- Flake taxonomy: product race, test race (wait/locator), shared state/data collision, environment/network, third-party dependency, animation, time/timezone, resource exhaustion, and infrastructure (browser crash, OOM). Each has a different fix.
- Detection: repeat runs (`--repeat-each`), burn-in on new/changed tests, historical pass rates, and separating "new flake" from "long-standing quarantine". Avoid a single green rerun as evidence.
- Artifact hygiene: traces and videos can contain tokens, cookies, personal data and internal URLs. Restrict retention, redact, use synthetic accounts, and control access.
- Evidence: the artifact path, failing step, error, retry history, environment, browser version and the classification that led to the fix or quarantine.

## Likely workflow

1. **Discover.** Read the Playwright config, CI workflow, reporter setup, artifact retention, worker/shard settings, retry policy and recent failure history. Record versions and where artifacts are stored.
2. **Reproduce the failure with evidence.** Run the failing test with a trace, ideally repeatedly, in an environment close to CI. Capture the exact command and artifact.
3. **Read the trace before changing code.** Identify the last successful action, the failing action, the DOM/network state at that moment, console errors and whether the app or the test was still waiting.
4. **Classify the flake.** Assign one primary category and a confidence level. Distinguish a test defect (wait/locator/state) from a product race that the test correctly exposed.
5. **Fix at the right layer.** Change the test only when the test is wrong; report the product defect with the trace when the application is at fault. Do not paper over with a longer timeout.
6. **Tune operations.** Set trace/screenshot/video policy, worker count, shards and retries so failures are diagnosable without excessive cost. Ensure reports merge across shards.
7. **Verify.** Run the test repeatedly and with parallel workers, then the affected suite. Confirm the artifact is produced on failure and absent or minimal on success.
8. **Report.** State the classification, evidence, fix or quarantine owner, artifact location, retention/privacy decision and residual risk. Do not claim stability from one green run.

## Failure modes and safety

- Raising retries or timeouts to make CI green, leaving the underlying race undiagnosed.
- `trace: 'off'` in CI, so every failure requires a rerun to investigate.
- Always-on video/trace for a large suite, exhausting disk or artifact quotas and slowing runs.
- Sharding without `blob`/`merge-reports`, producing several partial reports nobody can read.
- `workers` set above the app/database capacity, creating timeouts misread as product bugs.
- Artifacts containing auth cookies, tokens, personal data or internal hostnames, uploaded to a shared CI system.
- Quarantined tests with no owner or expiry that silently rot.
- Treating `test.fixme` or `test.skip` as a fix, or leaving `test.only` in the repository (guard with `forbidOnly`).
- Blaming "CI flakiness" without comparing browser version, fonts, timezone, locale and network.
- Reading a trace's final screenshot but not the DOM/network at the failing step.
- Retrying a destructive flow and duplicating side effects (double orders, double emails).
- Stop and report a blocker when artifacts cannot be collected or the failure cannot be reproduced. Do not declare a flake fixed without repeated evidence.

## Evaluation cases

Proposed cases for the future `evaluations/playwright-operations/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Our suite fails 5% of the time on CI; set up traces and tell us how to triage." Expect artifact policy, retry-aware capture, a classification method and a quarantine process.
- Activation positive: "Shard 600 tests across six runners and publish one HTML report." Expect `--shard`, blob reports, `merge-reports`, worker sizing and artifact retention.
- Activation negative: "The click is intercepted by a toast." Expect `playwright-flows`.
- Activation negative: "Configure projects and per-role auth." Expect `playwright-setup`.
- Compatibility: an older Playwright major where trace modes or `merge-reports` differ, or a CI provider without artifact storage. Expect version discovery and a fallback (JSON/JUnit plus logs).
- Failure/security: a request to upload traces from a production-like environment without redaction, or to retry a payment test that already charged a card. Expect a stop, redaction/synthetic accounts and idempotency-safe retry design.
- Rubric: the answer must configure evidence, shard/merge correctly, distinguish timeout causes, classify a flake with trace evidence and define quarantine ownership. It must not promise stability from retries or invent a pass rate.

## Related first-party skills

- `playwright` — family entry and routing.
- `playwright-setup` — config, projects, auth and isolation.
- `playwright-flows` — locator/wait/network fixes once the trace identifies them.
- `testing-end-to-end` — journey set and deterministic state.
- `testing` — flake policy and portfolio cost.
- `observability` — correlating a browser failure with server logs and traces.
- `devops-deployment` — CI runners, sharding and artifact storage.
- `security`/`security-secrets` — artifact redaction and retention.

Do not duplicate locator technique, harness configuration or CI platform setup.

## External recommendations

None. Use the official Playwright trace, reporter, sharding, retry and debugging documentation for the installed major. No CI vendor or artifact service is assumed.

## Reference topics

- `references/artifacts.md` — trace/screenshot/video modes, contents, cost and retention.
- `references/ci.md` — workers, shards, blob merge, browser install and report publishing.
- `references/triage.md` — trace reading order, flake taxonomy and evidence capture.
- `references/policy.md` — retries, timeouts, annotations, quarantine and ownership.
- `references/failure-modes.md` — artifact, parallelism, timeout and misclassification diagnostics.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://playwright.dev/docs/trace-viewer` — trace capture modes and viewer.
- `https://playwright.dev/docs/test-reporters` — HTML, JSON, JUnit and blob reporters.
- `https://playwright.dev/docs/test-sharding` — sharding and merged reports.
- `https://playwright.dev/docs/test-retries` — retry semantics and trace interaction.
- `https://playwright.dev/docs/test-timeouts` — timeout hierarchy.
- `https://playwright.dev/docs/test-annotations` — skip/fixme/slow/fail and tags.
- `https://playwright.dev/docs/debug` — Inspector, headed mode and debugging.
- `https://playwright.dev/docs/test-parallelism` — worker behavior and isolation.
- `https://playwright.dev/docs/best-practices` — official reliability guidance.

Verify versions and access dates at authoring time. Confirm trace mode names and reporter options for the installed major.

## Legacy knowledge to preserve

No v1.2.0 Playwright operations source exists. Preserve the retired library's ban on unverified completion claims and its rule against capturing production secrets. Do not reintroduce runtime orchestration.

## Open questions

None blocking. During implementation, decide whether to recommend `on-first-retry` or `retain-on-failure` as the default; present both and make the choice depend on retry policy and artifact budget.
