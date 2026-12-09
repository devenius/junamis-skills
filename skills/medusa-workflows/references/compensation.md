# Compensation

## When to load this reference

Load when a workflow performs an external side effect, when a failed workflow left data behind, or when designing undo logic for a multi-step operation.

## What compensation is

A compensation function is the second argument to `createStep`:

```ts
const createRecordStep = createStep(
  "create-record",
  async (input, { container }) => {
    const service = container.resolve("recordService")
    const record = await service.create(input)
    return new StepResponse(record, record.id)
  },
  async (recordId, { container }) => {
    if (!recordId) return
    const service = container.resolve("recordService")
    await service.delete(recordId)
  }
)
```

The docs are explicit about when it runs: **only if an error occurs later in the workflow**. It does not run when the workflow succeeds. It also does not run for the step that itself threw before returning a response.

## The data contract

- The compensation receives the **second** `StepResponse` argument.
- It also receives `{ container }`, so it can resolve services.
- If the step throws before returning, no compensation data exists; handle `undefined` defensively.
- `StepResponse.permanentFailure(message, data)` fails the step and workflow but still passes `data` to compensation. The docs note the loop-handling form is available after v2.0.5.

Use `permanentFailure` when a loop partially succeeded:

```ts
try {
  await promiseAll(ids.map(async (id) => {
    const before = await service.retrieve(id)
    await service.delete(id)
    removed.push(before)
  }))
} catch (error) {
  return StepResponse.permanentFailure(String(error), removed)
}
```

## Rules for a safe compensation

1. **Idempotent.** The engine may retry or a later step may already have undone the change. Delete by ID tolerates absence; restore only if absent.
2. **Narrow.** Undo only what this step did, using IDs captured at invoke time. Never delete by broad filter.
3. **Tolerant of partial state.** External systems may have applied the change, rejected it, or applied it twice. Read the current state before writing.
4. **Bounded.** No unbounded waits or interactive prompts. If a human must intervene, record a durable remediation intent instead.
5. **Observable.** Log the action, the target and the outcome without secrets or personal data.
6. **Ordered.** Compensation runs in reverse order of successful steps; do not assume a later resource still exists.

## Locks and compensation

`acquireLockStep` has a compensation that releases the lock automatically if the workflow fails after acquisition. If you release manually with `releaseLockStep`, make sure the pair is balanced. A lock without an owner can be released by another execution once its TTL expires; set a TTL longer than the flow or pass a unique `ownerId`.

## Failure of compensation itself

Compensation can throw. The workflow remains failed, and the error appears in the execution's errors with `handlerType: compensate`. Recovery then needs human reconciliation:

1. Read the stored workflow execution and its errors.
2. Compare the external system's state with the intended inverse.
3. Apply an idempotent repair step, never a blind retry of the whole workflow.
4. Record what was repaired and why.

## Anti-patterns

| Anti-pattern | Why it fails |
|---|---|
| Compensation deletes by name or status | Removes records created by another execution |
| Compensation assumes the resource exists | Errors on retry or partial failure |
| No compensation for an external charge or email | Side effect survives failure |
| Using compensation as business logic | It only runs on failure, not success |
| Compensating a step that never succeeded | Wrong target; guard with returned data |
| Ignoring compensation errors | Silent inconsistency |

## Test recipe

- Force the second step to throw.
- Assert the first step's effect is gone exactly once.
- Run the same test twice; assert the second compensation is harmless.
- Fail inside a loop; assert `permanentFailure` data reached compensation.
- Inspect the stored execution for `compensating` then `failed`.
