# Operations failure modes and recovery

## Pipeline failures

**`cypress run` cannot find a browser.**
Cause: no browser installed in the container, or Electron is the deprecated default.
Fix: install Chrome/Firefox in the image, pass `--browser`, set `defaultBrowser`. Do not silently fall back to Electron.

**Binary not installed.**
Cause: `CYPRESS_INSTALL_BINARY=0` or a skipped postinstall.
Fix: run `cypress install` or cache `~/.cache/Cypress` keyed on version.

**Works locally, fails in CI.**
Cause: version drift (Cypress, browser, Node), viewport, missing env, shared data.
Fix: pin versions, print the resolved config, reproduce headed with the CI browser, read the artifact.

## Parallelization failures

**Run never completes.**
Cause: machines have different CI build IDs, a group joins late, or the Run Completion Delay.
Fix: check provider env vars or set `--ci-build-id`, verify `--group`, use the Run Completion API with `expectedGroupCount`.

**One shard dominates.**
Cause: file-based distribution and uneven spec durations.
Fix: split large specs; rely on duration-based balancing where available; otherwise rebalance manually.

**Duplicate or missing specs.**
Cause: overlapping `--spec` globs across jobs.
Fix: make shard globs disjoint; verify the union equals the suite.

## Artifact failures

**No video/screenshot on failure.**
Cause: `video: false`, upload step skipped on failure, wrong path, retention expired.
Fix: enable deliberately, upload with `if: failure()`, check folder config.

**Disk or cost spike.**
Cause: full videos for every run, long retention, no compression.
Fix: video on failure only, compression on, shorter retention, clean workspace.

**Secret in artifact.**
Fix: rotate, delete, mask typing, restrict access, and add a scan.

## Flake failures

**Green only after retries.**
Cause: real race or leaked state masked by retries.
Fix: log the first failure, fix or quarantine with an owner; never raise retries to close the ticket.

**Quarantine with no owner.**
Cause: skipped specs accumulate.
Fix: require owner, reason and expiry; review the list each run.

## Unsafe requests

- Running against production or shared data: stop and use an isolated environment.
- Disabling TLS or auth checks: refuse; fix the environment.
- Committing credentials or `cypress.env.json`: remove, rotate, use CI secrets.

Report blocked work with what is missing and what was verified.
