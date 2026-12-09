# Workflow sources and version notes

## When to load this reference

Load when a claim depends on a Medusa version, a step option name, a documented default or an API shape. Confirm against the installed package and the matching documentation.

## Verified anchors

Checked 2026-12-09. `@medusajs/medusa` was 2.23.2 on npm; the docs update page stated 2.23.1, so documentation may lag the package. Documentation snapshots are not proof of a project's configuration.

| Source | What it establishes | Version note |
|---|---|---|
| Workflows chapter | `createStep`, `createWorkflow`, `StepResponse`, `WorkflowResponse`, execution from route, subscriber and job | Checked 2026-12-09 |
| Compensation chapter | Compensation runs only on error; second `StepResponse` argument; `permanentFailure`; loop handling after v2.0.5 | Version-dependent |
| Errors chapter | Default compensation behavior; `throwOnError`; `skipOnPermanentFailure`; `continueOnPermanentFailure` | Checked 2026-12-09 |
| Conditions chapter | `when`/`then`; no if/else, loops or transforms inside; explicit naming | Checked 2026-12-09 |
| `transform` chapter | Lazy evaluation; not for validation; date creation | Checked 2026-12-09 |
| Hooks chapter | `hooks` property; one handler per hook; hook compensation; `additional_data` | Checked 2026-12-09 |
| Locks chapter | `acquireLockStep`/`releaseLockStep`; TTL; owner; nested workflow caveat; Locking Module | Checked 2026-12-09 |
| Retry chapter | `maxRetries`, `retryInterval`, `autoRetry` (since 2.10.2), `retryIntervalAwaiting`, `maxAwaitingRetries`, timeout interaction | Version-dependent |
| Long-running chapter | `async: true` step; waiting; `setStepSuccess`/`setStepFailure`; subscribe/unsubscribe | Checked 2026-12-09 |
| Store executions | `store`, `retentionTime`, `idempotent`; transaction ID reuse; `SkipExecutionError` | Requires a persistent engine |
| Events chapter | Subscriber shape; local versus Redis event module; hook versus subscriber guidance | Checked 2026-12-09 |
| Scheduled jobs chapter | `src/jobs`; `name`; cron `schedule`; `context.scheduledFor` since 2.17.0 | Version-dependent |

## Version facts

- npm latest `@medusajs/medusa`: **2.23.2**, engines **node >=22.22.0**, MIT.
- Documentation update page at check time: **2.23.1**.
- Minor releases may include breaking changes; update with `npx medusa db:migrate`, per-module rollback and codemods.
- Step retry `autoRetry` and `retryStep` were added in **2.10.2**.
- The workflow engine in-memory provider is development-oriented; Redis is the production choice for durable schedules.

## Behaviors that require discovery

- Exact option names and defaults for `timeout`, `maxRetries`, `retryIntervalAwaiting` and execution storage in the installed version.
- Whether the project uses the in-memory or Redis workflow engine and event module.
- Whether worker mode is split, and which process runs subscribers and jobs.
- Which core workflows are already wrapped, and which hooks are already consumed.
- Test harness configuration for workflows in this project.

## Dated source register

- https://docs.medusajs.com/learn/fundamentals/workflows
- https://docs.medusajs.com/learn/fundamentals/workflows/compensation-function
- https://docs.medusajs.com/learn/fundamentals/workflows/errors
- https://docs.medusajs.com/learn/fundamentals/workflows/conditions
- https://docs.medusajs.com/learn/fundamentals/workflows/variable-manipulation
- https://docs.medusajs.com/learn/fundamentals/workflows/workflow-hooks
- https://docs.medusajs.com/learn/fundamentals/workflows/locks
- https://docs.medusajs.com/learn/fundamentals/workflows/retry-failed-steps
- https://docs.medusajs.com/learn/fundamentals/workflows/long-running-workflow
- https://docs.medusajs.com/learn/fundamentals/workflows/store-executions
- https://docs.medusajs.com/learn/fundamentals/events-and-subscribers
- https://docs.medusajs.com/learn/fundamentals/scheduled-jobs
- https://docs.medusajs.com/resources/references/workflows
- https://docs.medusajs.com/resources/medusa-workflows-reference
- https://docs.medusajs.com/learn/update
- https://registry.npmjs.org/@medusajs/medusa/latest

All accessed 2026-12-09.
