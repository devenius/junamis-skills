# CI and sharding

## Execution shape

A typical sharded pipeline:

1. **Install** dependencies and browsers (`npx playwright install --with-deps`), cached where the CI supports it.
2. **Shard** the run: `npx playwright test --shard=1/4` across four jobs.
3. **Report** each shard with the blob reporter.
4. **Upload** blobs (and failure traces) as artifacts.
5. **Merge** in a final job: `npx playwright merge-reports --reporter=html ./blob-report`.
6. **Publish** the merged HTML report and machine-readable results.
7. **Expire** artifacts on a schedule.

Without step 5, four jobs produce four partial reports.

## Sharding

- `--shard=<index>/<total>`, 1-based.
- Splits by test/file, not by measured duration; uneven shards are normal.
- Balance by timing data or by project split if the imbalance is large.
- Each shard needs the same environment, seed contract and dependencies.
- A shard with no tests: newer versions fail the run with "No tests found" unless `--pass-with-no-tests`. Verify the shard selection.
- Sharding does not isolate shared data; parallel shards can collide in the same database.

## Workers

`workers` is per shard, so total concurrency is shards × workers. Bound it by:

- CPU and memory of the runner;
- application and database capacity;
- third-party rate limits;
- test data isolation.

Too many workers produce timeouts and "target closed" errors that look like product bugs. Measure before increasing.

## Browser install

- Install only the browsers the matrix needs.
- `--with-deps` installs OS packages; missing them is a common CI-only failure.
- Cache the browser download keyed by Playwright version.
- A mismatch between the cache and the installed version causes "executable doesn't exist".
- Docker images that bundle browsers must match the Playwright version.

## Report publishing

- HTML report: upload as an artifact, or publish to a static host with access control.
- JUnit/JSON: feed the CI test UI.
- Keep raw traces separately from the summary report.
- Link the merged report from the pull request or run summary.
- Do not publish a report containing secrets or personal data to a public location.

## Reproducing CI locally

- Match the Node version and browser version.
- Match timezone, locale and fonts where layout or time matters.
- Match worker count.
- Use the same environment or a faithful preview.
- Re-run with `--repeat-each` to expose the flake.

Record the exact command and environment in the bug report.

## Retry and artifact interaction

- With `retries: 1` and `trace: 'on-first-retry'`, the trace exists only for the retry, not the original failure.
- Prefer preserving the first failure (`retain-on-first-failure`) when the bug may be order- or state-dependent.
- A flaky pass should fail the pipeline if the policy treats flakes as defects (`failOnFlakyTests` or equivalent).

## Destructive flows

Never shard destructive tests against a shared environment without isolated data. Retries can repeat side effects (double charge, double email). Make the flow idempotent or disable retries for it.
