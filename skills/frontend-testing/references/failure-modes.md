# Frontend test failure modes

## When to load this reference

Load when a browser test is flaky, a mock has drifted, CI fails only remotely, or artifacts may contain sensitive data.

## Flake diagnosis

| Signal | Likely cause | Confirm | Fix |
|---|---|---|---|
| Passes locally, fails in CI | Environment, versions, locale, parallelism | Compare config, browser, time zone and workers | Pin the environment; run the same command |
| Passes alone, fails in the suite | Shared data or account | Run isolated and in a different order | Unique data per run and worker |
| Fails after a delay | Fixed sleep or animation | Inspect the trace timeline | Wait on a visible condition |
| Fails on the first run only | Cold server, cache or auth setup | Check server logs and setup project | Warm or wait explicitly; make setup a dependency |
| Fails randomly at one locator | Ambiguous selector or strict mode | Read the trace and DOM snapshot | Scope by region and accessible name |
| Fails only with retries disabled | Retry is masking a race | Run with retries off and capture first failure | Fix the race; keep retries for diagnostics only |
| Fails only on mobile viewport | Layout, pointer or virtual keyboard behavior | Run the same test at that viewport | Fix the UI or split the project |
| Fails on date or currency | Time zone or locale | Print the computed values | Freeze the clock and set the locale |
| Visual diff on every run | Fonts, animations or dynamic content | Inspect the diff region | Pin fonts, disable animation, mask volatile areas |
| Accessibility rule fails after a route change | Focus or name changed | Inspect the accessibility tree | Fix the component, not the rule |

## Mock drift

| Symptom | Cause | Recovery |
|---|---|---|
| Test passes, real API fails | Handler shape no longer matches the schema | Derive handlers from shared types or add a contract check |
| Unhandled request warning | A new call escaped the mock | Fail on unhandled requests and add the handler |
| Cache or retry behavior untested | The data client itself was mocked | Mock only HTTP; exercise the real client |
| Error path impossible to reach | Only success handlers exist | Add 4xx, 5xx, timeout and malformed-body handlers |
| Auth state differs from production | Mock session shape is stale | Share the session type; verify logout and expiry |
| Streaming test hangs | Chunks not modeled | Model the stream or use a real test server |

## False green

| Pattern | Why it misleads | Correction |
|---|---|---|
| Asserting page load | The business action may have failed | Assert the outcome and persisted effect |
| Snapshot of everything | Diffs are rubber-stamped | Snapshot stable, intentional output only |
| Retry to green | The defect still affects users | Capture first failure, fix cause |
| Environment guard skips | Release-blocking tests silently skip | Fail or report skipped critical tests |
| Only happy path | Errors and denials are untested | Add negative and recovery cases |
| Coverage target | High coverage with weak assertions | Review assertion strength; use mutation checks where valuable |
| Scanner pass | Accessibility subset only | Add keyboard and manual checks |
| Visual threshold too loose | Small but real shifts pass | Tighten with a deterministic environment |

## CI-only failure

1. Reproduce with the CI image, browser version and command.
2. Compare Node or runtime version, package manager, lockfile and environment variables.
3. Check time zone, locale, viewport, device scale and feature flags.
4. Check parallelism, shard assignment and shared services.
5. Read the trace and server logs from the failed run, not a re-run.
6. Fix the environmental cause or make the test independent of it.
7. If the cause cannot be isolated, quarantine with an owner and an expiry.

## Artifact safety

Traces, videos, screenshots, HAR files and console logs can contain credentials, cookies, personal data and internal URLs.

- Redact authorization headers, cookies and form values before retention.
- Restrict artifact access to the team that needs it.
- Set a retention period and delete expired artifacts.
- Do not attach production data or live payment details.
- Rotate any secret that appears in an artifact, even briefly.
- Review a sample artifact after changing redaction rules.

## Quarantine policy

Quarantine is a bounded exception, not a fix.

| Field | Required |
|---|---|
| Owner | A person or team |
| Reason | Link to the failure or issue |
| Scope | Test id or journey |
| Expiry | Date or release |
| Replacement | Manual check or lower-level coverage |
| Exit | Fix, rewrite or delete with justification |

A quarantined test that is still counted as coverage is a false signal. Report the count and the risks it leaves open.

## Reporting template

| Field | Content |
|---|---|
| Command | Exact command and working directory |
| Environment | Runner, browser, runtime, locale, time zone, workers |
| Result | Passed, failed, skipped, quarantined |
| Artifacts | Trace, screenshot, video, logs and their location |
| Cause | Confirmed, suspected or unknown |
| Fix | What changed and what was re-run |
| Gaps | Risks left to another level or manual check |

Never claim a suite passed because a single test passed, and never claim a failure was fixed without a re-run.

## Sources

- Playwright, *Best practices* (checked 2026-12-08): https://playwright.dev/docs/best-practices
- Playwright, *Trace viewer* (checked 2026-12-08): https://playwright.dev/docs/trace-viewer
- Playwright, *Test configuration* (retries, workers, sharding; checked 2026-12-08): https://playwright.dev/docs/test-configuration
- Google Testing Blog, *Test Sizes* (checked 2026-12-08): https://testing.googleblog.com/2010/12/test-sizes.html
- W3C WAI, *ARIA Authoring Practices Guide* (checked 2026-12-08): https://www.w3.org/WAI/ARIA/apg/
