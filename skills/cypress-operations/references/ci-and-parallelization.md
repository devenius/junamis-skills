# CI and parallelization

## The CI command

```
npx cypress run --browser chrome --spec "cypress/e2e/**"
```

Add deliberately:

- `--record --key <key>` to record to Cypress Cloud;
- `--parallel` to distribute specs (requires recording);
- `--group <name>` to label a run (browser, spec context, package);
- `--ci-build-id <id>` to link machines when the provider variable is wrong;
- `--config` / environment variables to override settings per job.

Pin Cypress and the browser version in CI. Install the Cypress binary once and cache it; do not rebuild the app for each shard if it can be shared.

## Headless, headed, interactive

- `cypress run` (headless) is the only mode for a pipeline.
- `cypress run --headed` reproduces a CI failure with a visible browser on a machine that has a display or virtual framebuffer.
- `cypress open` is for local authoring and debugging; never gate a merge on it.
- `cypress open --headless` supports agent-driven debugging without taking focus.

## Parallelization with Cypress Cloud

Parallelization is **file-based**: each spec file goes to one machine. Cypress Cloud estimates each spec's duration from history and hands specs to machines as they free up, minimizing total time.

- Requires `--record` and `--parallel`.
- Specs of similar duration balance best; split a very large spec.
- The run order is not guaranteed.
- `--group` lets you combine several `cypress run` invocations into one run (for example per browser or per package).
- Machines are linked by a CI build ID, derived from provider environment variables (GitHub Actions `GITHUB_RUN_ID`, CircleCI `CIRCLE_WORKFLOW_ID`, Jenkins `BUILD_NUMBER`, GitLab `CI_PIPELINE_ID`, and others). Override with `--ci-build-id`.
- The Run Completion Delay (default 60 s) waits after the last known machine; the Run Completion API can finish early when groups are known.

## Without Cloud

If you cannot record, split specs yourself:

```
# job 0 of 4 (use NR % 4 == 2, 3, 0 for the other shards)
SPECS=$(find cypress/e2e -name '*.cy.ts' | sort | awk 'NR % 4 == 1' | paste -sd, -)
npx cypress run --spec "$SPECS"   # --spec takes a comma-separated list
```

This is static and unbalanced: a slow spec still dominates its shard. Rebalance by measured durations or organize specs so each shard has similar work. Do not claim load balancing that you do not have.

## Caching

- Cache the Cypress binary (`~/.cache/Cypress`) keyed on the Cypress version.
- Cache the package manager store, not `node_modules` across incompatible platforms.
- Rebuild the app artifact only when source changes; share it across shards.

## Cost and time

Measure wall-clock and machine-minutes before and after. More machines reduce wall-clock but not total cost; long artifact retention and full-video runs add cost quietly. State which metric you optimized.
