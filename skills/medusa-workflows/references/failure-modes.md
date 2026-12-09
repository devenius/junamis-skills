# Workflow failure modes

## When to load this reference

Load when a workflow is stuck, retrying, duplicated, uncompensated, or when an execution must be resumed or debugged.

## Diagnose from the execution record

Enable execution storage (`store: true` with `retentionTime`) or use the Redis workflow engine, then inspect:

- `state`: `done`, `failed`, `invoking`, `compensating`, `skipped`.
- `hasFailedSteps`, `hasSkippedSteps`, `hasWaitingSteps`, `hasRevertedSteps`.
- Per-step state and output under `execution.steps`.
- `context.errors`: each has `action` (step ID), `handlerType` (`invoke` or `compensate`) and `error`.

Retrieve with `workflowEngineService.listWorkflowExecutions({ transaction_id })`. The admin also shows stored executions under Settings → Workflows.

## Constructor-time mistakes

| Mistake | Symptom | Fix |
|---|---|---|
| `if` on a step result | Branch always taken or always skipped | `when(...).then(...)` |
| Loop over step output | Empty or undefined array | `transform` |
| Mutating a result | Later steps see stale data | Pass explicit values |
| `new Date()` in constructor | Frozen at build time | `transform({}, () => new Date())` |
| Validation inside `transform` | Error at the wrong time or never | A validation step |
| Random `when-then` name | Production errors from name collision | Pass an explicit name |

## Runtime mistakes

| Mistake | Symptom | Fix |
|---|---|---|
| No compensation | Side effect survives failure | Add compensation; reconcile once |
| Non-idempotent compensation | Retry deletes valid data | Guard by ID and current state |
| Missing `StepResponse` data | Compensation receives `undefined` | Return the IDs it needs |
| Throwing before return in a loop | Partial progress lost | `StepResponse.permanentFailure` |
| Assuming order of independent steps | Race in data dependencies | Reference outputs explicitly |
| Provider call inside a DB transaction | Connection held, timeouts | Intent → provider → second transaction |

## Duplicate and concurrent execution

- A retry, webhook replay or double-click can run the same workflow twice.
- Use a stable `context.transactionId`, and enable `idempotent: true` plus `retentionTime` so a finished execution is returned instead of rerun.
- Handle `SkipExecutionError`: another execution already started for the transaction ID.
- Use the Redis engine so multiple instances share executions; in-memory only detects within one process.
- Still make external effects idempotent: workflow idempotency does not protect a provider call with its own side effect.

## Stuck or waiting

| Cause | Evidence | Recovery |
|---|---|---|
| `async` step never resumed | `hasWaitingSteps`, step waiting | Persist transaction ID; call `setStepSuccess` / `setStepFailure` |
| `retryInterval` scheduled but process restarted | In-memory engine loses the schedule | Use Redis engine; retry manually |
| Lock held by a dead execution | Waits until TTL | Wait for TTL or release with the owner; fix TTL/owner |
| Timeout not set | Waits indefinitely | Add step/workflow `timeout` |
| Nested workflow lock deadlock | Parent and child both lock | Acquire in the parent only |

## Retry storms

Immediate retries with no interval amplify an outage. Set bounded `maxRetries`, add `retryInterval` with backoff at the outer layer, and use `autoRetry: false` when an operator must decide. For async steps, `maxAwaitingRetries` counts every execution including the first, while `maxRetries` counts failures only.

## Hook and event problems

- A hook accepts one handler; a second registration silently loses one.
- A subscriber runs outside the original transaction and may run twice.
- Events emit only after the workflow succeeds.
- In worker mode, subscribers and jobs run in the worker; logs may be there.

## Reporting

State what was observed: execution ID, state, step, error, and what was or was not repaired. Report `blocked` if the provider or execution record is unavailable. Do not claim a retry or compensation succeeded without the record.
