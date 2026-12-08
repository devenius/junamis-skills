# Artifacts: traces, screenshots, video and reports

## Trace

A trace is a zip of the run: actions, before/after DOM snapshots, network log, console, source, and (in newer versions) optional aria and screen snapshots. It is the primary debugging artifact.

| Mode | Records | Keeps | Use |
|---|---|---|---|
| `off` | No | — | Never in CI |
| `on` | Every test | Every test | Short-lived local debugging only |
| `retain-on-failure` | Every test | Failures | Good default without retries |
| `on-first-retry` | On retries | First retry | Pairs with `retries >= 1` |
| `on-all-retries` | On retries | All retries | Comparing attempts |
| `retain-on-first-failure` | Every test | First failure | Preserves the original failure |

Mode names are version-sensitive. Newer versions accept an object with snapshot choices, for example `{ mode: 'on', snapshots: { dom: true, aria: true, screen: true } }`. Confirm against the installed docs.

Open with `npx playwright show-trace trace.zip`, the HTML report, or UI mode. Trace contents can include form values, cookies and headers: treat them as sensitive.

## Screenshots

`off`, `on`, `only-on-failure`. Full-page versus viewport matters for long pages. Cheap and useful; not a substitute for the DOM snapshot.

## Video

`off`, `on`, `retain-on-failure`, `on-first-retry`, plus newer modes. Video is large, slow to encode and rarely more informative than a trace. Keep it for a demo or a narrow set, not for the whole suite.

## Reporters

| Reporter | Output | Use |
|---|---|---|
| `list`, `line`, `dot` | Console | Local |
| `html` | Interactive site | Human review; `show-report` |
| `json` | Structured results | Tooling |
| `junit` | XML | CI test UI |
| `blob` | Mergeable archive | Sharded runs |
| `github` | Annotations | GitHub Actions |
| `failures` | Failures and successful retries only | Noise reduction (newer) |

Multiple reporters can be configured as an array. `--reporter` replaces the config; newer versions add `--add-reporter`. Newer HTML/JSON/JUnit options can keep only failures (`onlyFailures`).

## Where artifacts land

- `outputDir` holds per-test output (traces, screenshots, video, attachments).
- The HTML report is usually `playwright-report/`.
- CI uploads these directories; retention is set by the CI system.
- `testInfo.attach(name, { body, contentType })` adds custom evidence, such as an API response or a log excerpt.

## Cost and retention

Estimate: tests × retries × size per trace. A large suite with always-on traces can fill a runner disk before the job uploads. Prefer failure-focused capture, short retention for pull requests, longer for release runs, and a size cap with alerts.

## Hygiene

- Synthetic accounts only.
- Redact or avoid capturing tokens, cookies, personal data and internal hostnames.
- Restrict report access; do not publish traces to a public URL.
- Delete old artifacts; rotate any credential that leaked.
- Never upload `storageState`; it is a credential, not an artifact.
