---
name: medusa-workflows
description: "Design, extend and debug business logic in Medusa 2.x with the Workflows SDK: createStep and createWorkflow, typed input and output, StepResponse and compensation, when/then conditions, transform, parallel and nested steps, workflow hooks, error handling and permanentFailure, retries, locks, timeouts and long-running executions, plus events, subscribers and scheduled jobs. Use when adding a flow behind an API route, subscriber or job in a Medusa project, or when a workflow fails, retries, hangs or must roll back."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: medusa
  category: product-integrations
  kind: capability
---

# Medusa workflows

## Purpose and activation

Outcome: a Medusa workflow whose steps are small, typed, idempotent and correctly compensated, executed from a route, subscriber or scheduled job without business logic leaking into the caller.

Activate when:

- a new business flow must run behind an API route, subscriber or scheduled job;
- a workflow must roll back side effects when a later step fails;
- steps need conditions, data transforms, parallel execution or nesting;
- a core workflow needs custom logic through a hook;
- a step must retry, time out, hold a lock or wait asynchronously;
- an event or cron job should trigger a workflow;
- a workflow hangs, retries forever, double-applies an effect or leaves data inconsistent.

The unit of work is a **workflow execution**: an ordered set of steps with a durable transaction, tracked by the Workflow Engine Module.

## When not to use

| Concern | Use instead |
|---|---|
| Defining modules, data models, links or migrations | `medusa-modules` |
| Route files, validation, authentication or RBAC | `medusa-api` |
| Commerce rules for products, prices, carts or orders | `medusa-commerce`, `medusa-order-lifecycle` |
| Deployment, worker mode, Redis providers or logging setup | `medusa-operations` |
| Generic queue, cron or job-queue design outside Medusa | `message-queues`, `bullmq-jobs` |
| Generic domain logic, transaction boundaries or retry policy | `backend-business-logic`, `backend-resilience`, `database-transactions` |
| Admin dashboard widgets | `medusa-admin` |

## Project discovery

Record evidence before writing code:

| Area | Evidence to collect |
|---|---|
| Version | `@medusajs/medusa` and `@medusajs/framework` versions from the lockfile; docs checked against 2.23.2 (npm) |
| Layout | `src/workflows`, `src/workflows/steps`, `src/workflows/hooks`, `src/subscribers`, `src/jobs` |
| Workflow engine | In-memory or Redis provider; whether executions are stored |
| Event module | Local or Redis event provider; worker mode (`shared`, `server`, `worker`) |
| Locking | Locking Module provider and timeout behavior |
| Existing flows | Core workflows already used, custom steps, consumed hooks, subscriber events |
| Entry points | Which route, subscriber or job runs the flow, and what it validates |
| Tests | Integration test setup for workflows and routes, fixtures and database reset |
| Acceptance | The observable output, emitted event and database state that prove success |

Version-dependent: step configuration options and long-running behavior change between minors. Read the installed package and the matching docs, not memory.

## Workflow

1. **Place the flow at the right entry point.** Keep the route, subscriber or job thin: validate input, call the workflow, shape the response. Business rules belong in steps.
2. **Declare input and output types.** Type the workflow input, type each step input, and return a `WorkflowResponse`. Validate untrusted input at the route or subscriber boundary before it reaches the workflow.
3. **Split into single-purpose steps.** Each step does one thing and returns `new StepResponse(value, compensationData)`. Pass the compensation data the undo needs, not the whole world.
4. **Write compensation for every side effect.** `createStep(name, invoke, compensate)` runs `compensate` only when a later error occurs. Compensation must be idempotent and must tolerate partial work.
5. **Compose with the SDK, not plain JavaScript.** Use `transform` for derived values, `when(...).then(...)` for conditions, parallel helpers for independent steps, and `otherWorkflow.runAsStep({ input })` for nesting. Workflow constructors cannot use `if`, loops or mutation of step results.
6. **Handle failure deliberately.** Let errors propagate by default. Use `StepResponse.permanentFailure(message, data)` when a loop must pass partial progress to compensation. Use `throwOnError: false` at the caller to inspect returned errors, and `skipOnPermanentFailure` or `continueOnPermanentFailure` only when the semantics are understood.
7. **Configure retries, locks and timeouts.** Set `maxRetries`, `retryInterval` and `autoRetry` on transient steps. Wrap critical sections in `acquireLockStep`/`releaseLockStep`. Set a step `timeout` where a step can wait forever.
8. **Model long-running work.** An `async: true` step that returns nothing pauses the workflow until the Workflow Engine `setStepSuccess` or `setStepFailure` is called. Enable execution storage when status must be read later.
9. **Expose and consume hooks.** Add hooks to custom workflows so others can inject steps; consume core hooks in `src/workflows/hooks` instead of overriding a core workflow. A hook accepts one handler.
10. **Wire events and jobs.** Emit custom events from workflows or services; subscribe with a subscriber that is idempotent and runs a workflow. Schedule recurring work in `src/jobs` with a cron `schedule`, and keep jobs off the server process in worker mode.
11. **Make the whole path idempotent.** Use a stable transaction ID, an idempotent workflow configuration and idempotent steps for anything reachable by retry, webhook or cron overlap.
12. **Verify with integration tests.** Exercise success, failure and compensation, condition branches, retries, duplicate execution and async resumption.

### Step and workflow anatomy

| Element | Contract |
|---|---|
| `createStep(name, invoke, compensate?)` | Unique name; invoke returns `StepResponse`; optional compensation |
| `createStep({ name, maxRetries, retryInterval, autoRetry, timeout, async }, ...)` | Object form configures execution behavior |
| `new StepResponse(value, data)` | `value` flows to later steps; `data` flows to compensation |
| `StepResponse.permanentFailure(message, data)` | Fails step and workflow, still compensates, passes `data` |
| `createWorkflow(name, fn)` | Declarative constructor; returns `WorkflowResponse` |
| `workflow(container).run({ input, context, throwOnError })` | Executes; returns `result`, `transaction`, `errors` |
| `when(name?, data, predicate).then(fn)` | Runtime condition; no if/else, loops or transforms inside |
| `transform(data, fn)` | Evaluated only when its output is consumed |
| `hookName(handler, compensation?)` | Injects a step at a documented point; one handler per hook |

### Error and execution options

| Option | Effect | Use when |
|---|---|---|
| Default throw | Stops workflow, compensates earlier steps, caller fails | The operation must be all-or-nothing |
| `throwOnError: false` | Returns `errors` instead of throwing | The caller maps failures to a response |
| `permanentFailure` | Fails and compensates with partial data | A loop failed midway and must undo |
| `skipOnPermanentFailure: true` | Marks workflow skipped, no compensation | Failure is acceptable and caller continues |
| `skipOnPermanentFailure: "<step-id>"` | Resumes from a named step | Partial recovery is safe |
| `continueOnPermanentFailure: true` | Step marked failed, workflow continues | A non-critical branch may fail |
| `maxRetries` + `retryInterval` | Retries the step; interval makes it long-running | Transient network or provider errors |
| `autoRetry: false` | Leaves the step for manual `retryStep` | An operator must decide |
| `timeout` | Bounds step or workflow execution | A dependency can hang |

## Correctness, security and operations

**Correctness.** Workflow constructors are declarative: they run once to build a representation, so only SDK helpers may inspect runtime data. A step's compensation sees the second `StepResponse` argument and runs only on failure, never on success. Compensations can themselves fail; keep them idempotent and log their errors. Steps may run again after a crash, so every external write needs a dedupe key or an upsert. Do not assume steps run in written order when they are independent; pass data explicitly.

**Security.** Validate and authorize input at the entry point, before the workflow. Do not put secrets in step input, workflow metadata, logs or stored executions. Treat events and webhook payloads as untrusted; verify signatures in the subscriber or its workflow. A subscriber runs outside the original transaction, so it must not assume the originating request's auth context.

**Performance and operations.** Long steps hold workflow state, not a database transaction; never keep a transaction open across a provider call. Use `retryInterval` for genuinely long waits, and the Redis workflow engine in production so scheduled awaits survive restarts. Store executions only with a bounded `retentionTime`. Monitor failed, compensating, waiting and stuck executions, and alert on retry storms.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Missing compensation | Side effect survives a failed workflow | Add compensating step; reconcile manually once |
| Compensation not idempotent | Retried compensation deletes valid data | Guard by state or key; make delete/restore idempotent |
| Logic in the constructor | Values undefined or evaluated once | Move to a step, `transform` or `when` |
| Assumed step order | Later step sees stale data | Pass outputs explicitly; parallelize only independent steps |
| Duplicate execution | Two orders, charges or emails | Idempotent step plus transaction ID; dedupe at the effect |
| Retry storm | Provider hammered by immediate retries | Add `retryInterval`, bounded `maxRetries`, backoff outward |
| Lock not released | Workflow waits until TTL | Rely on compensation, set TTL, use an `ownerId` |
| Nested workflow deadlock | Lock acquired by parent and child | Acquire the lock in the parent around `runAsStep` |
| Async step never resumes | Execution stuck in waiting | Persist transaction ID, call `setStepSuccess`/`setStepFailure` |
| Subscriber not running | Event emitted, no handler | Check worker mode, event provider, subscriber config and logs |
| Hook consumed twice | Only one handler runs, silently | One consumer per hook; move extra logic into a step |
| Unstored execution | Cannot inspect or resume later | Enable `store` with `retentionTime`, or use Redis engine |

Recovery: read the stored execution and its step states, identify whether the failure is in invoke or compensate, preserve the transaction ID, and fix forward with an idempotent step. Report `blocked` when provider state or execution storage is unavailable. Never claim a workflow ran, compensated or retried unless the execution record or test output shows it.

## Verification and completion criteria

- **Success path:** run the workflow from its real entry point and assert output, emitted events and database state.
- **Compensation:** force a later step to throw; assert every earlier side effect was undone exactly once and the workflow state is failed.
- **Permanent failure:** fail inside a loop; assert partial data reached compensation.
- **Conditions:** test both branches of each `when`; assert the untaken branch produced no side effects.
- **Idempotency:** run twice with the same transaction ID; assert one effect and the stored execution behavior.
- **Retry and timeout:** simulate a transient error; assert the configured attempts and interval. Simulate a hang; assert the timeout.
- **Async resume:** pause at an async step, then call `setStepSuccess` and `setStepFailure`; assert continuation and compensation.
- **Job and subscriber:** assert the cron job and the event each invoke the workflow once, and that a duplicate event is harmless.
- **Evidence:** record the version, command, test name and observed execution state. Do not claim a check that was not run.

Complete when the flow has typed boundaries, one responsibility per step, compensation for every side effect, explicit failure semantics, idempotency at every external effect, and passing integration tests for success, failure, retry and duplicate execution.

## Related first-party skills

- `medusa` — family entry for project layout and version discovery; load first when the task is broad.
- `medusa-modules` — when the workflow calls a module service or a custom step needs a data model.
- `medusa-api` — when the workflow is exposed through a route, validated or authorized.
- `medusa-order-lifecycle` / `medusa-commerce` — when the flow is a cart, checkout, order, fulfillment, pricing or catalog operation.
- `medusa-operations` — when worker mode, Redis providers, logging or deployment affect execution.
- `backend-business-logic`, `backend-background-work`, `backend-resilience` — general service, job and retry design.
- `message-queues`, `bullmq-jobs`, `redis` — external queue and Redis semantics when Medusa providers are not enough.
- `database-transactions` — atomicity and isolation inside a step.
- `testing-integration`, `testing-unit` — test strategy and step-level tests.
- `observability` — traces, metrics and alerting for workflow executions.

## External recommendations

None apply from `catalog/external-skills.yaml`. The official `medusajs/medusa-agent-skills` repository exists but declares no license, so it is link-only research: do not copy or adapt its content. Use the official Medusa documentation as the primary source.

## Sources

Checked 2026-12-09 against `@medusajs/medusa` 2.23.2 (npm latest); the docs update page lagged at 2.23.1. Official Medusa documentation:

- Workflows: https://docs.medusajs.com/learn/fundamentals/workflows
- Compensation function: https://docs.medusajs.com/learn/fundamentals/workflows/compensation-function
- Error handling: https://docs.medusajs.com/learn/fundamentals/workflows/errors
- Conditions with when-then: https://docs.medusajs.com/learn/fundamentals/workflows/conditions
- Data manipulation with transform: https://docs.medusajs.com/learn/fundamentals/workflows/variable-manipulation
- Workflow hooks: https://docs.medusajs.com/learn/fundamentals/workflows/workflow-hooks
- Locks: https://docs.medusajs.com/learn/fundamentals/workflows/locks
- Retry failed steps: https://docs.medusajs.com/learn/fundamentals/workflows/retry-failed-steps
- Long-running workflows: https://docs.medusajs.com/learn/fundamentals/workflows/long-running-workflow
- Store workflow executions: https://docs.medusajs.com/learn/fundamentals/workflows/store-executions
- Events and subscribers: https://docs.medusajs.com/learn/fundamentals/events-and-subscribers
- Scheduled jobs: https://docs.medusajs.com/learn/fundamentals/scheduled-jobs
- Workflows SDK reference: https://docs.medusajs.com/resources/references/workflows
- Core workflows reference: https://docs.medusajs.com/resources/medusa-workflows-reference

## Reference map

| File | Load when |
|---|---|
| [Workflow anatomy](references/workflow-anatomy.md) | Structuring steps, typing inputs and outputs, composing with transform, when and nested workflows. |
| [Compensation](references/compensation.md) | Designing undo logic, passing data to compensation and handling partial failure. |
| [Events and jobs](references/events-and-jobs.md) | Emitting events, writing subscribers, scheduling cron jobs and choosing hooks versus events. |
| [Failure modes](references/failure-modes.md) | Diagnosing a stuck, retrying, duplicated or uncompensated workflow. |
| [Sources](references/sources.md) | Confirming a version, option name or API behavior against a dated source. |
