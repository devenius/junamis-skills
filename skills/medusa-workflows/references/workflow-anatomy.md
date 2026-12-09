# Workflow anatomy

## When to load this reference

Load when writing a new workflow or restructuring an existing one: choosing step boundaries, typing inputs and outputs, passing data between steps, or deciding between `transform`, `when`, parallel execution and nested workflows.

## The declarative constructor

`createWorkflow(name, fn)` does not execute `fn` like a normal function at request time. It runs once to build an internal representation of the steps. At that point, step results are placeholders with no values.

Consequences:

- You cannot use `if`, loops, array methods or mutation on step results inside the constructor.
- You cannot read a step result to decide what to do next; use `when(...).then(...)`.
- You cannot compute derived values with plain JavaScript; use `transform`.
- You can still use ordinary control flow inside a step's `invoke` function, because that runs at execution time.

## Step boundaries

A step should be one unit of work with one compensation. Good boundaries align with external effects: create a record, charge a provider, send a message, write a file. A step that does five unrelated writes needs five compensations and is hard to retry safely.

Each step returns:

```ts
return new StepResponse(valueForLaterSteps, dataForCompensation)
```

- `valueForLaterSteps` is consumed by later steps or the workflow response.
- `dataForCompensation` is passed to the compensation function if the workflow fails later. Pass identifiers and prior values, not entire aggregates.

## Input and output

```ts
type WorkflowInput = { id: string; dryRun?: boolean }

const myWorkflow = createWorkflow("my-workflow", function (input: WorkflowInput) {
  const result = doWorkStep(input)
  return new WorkflowResponse({ result })
})
```

Rules:

- Type the workflow input and every step input.
- Validate untrusted input at the caller (route or subscriber) before running the workflow; steps assume valid shapes.
- Return an explicit `WorkflowResponse`, not an implicit value.
- Keep the output stable: callers and stored executions depend on it.

## Passing data between steps

```ts
const a = stepA()
const b = stepB({ a })
const combined = transform({ a, b }, (data) => ({
  label: `${data.a.id}:${data.b.total}`,
}))
```

`transform` is lazy: it is only evaluated when its result is passed to a step or returned. Use it for mapping, filtering, joining and creating runtime values such as `new Date()`. Do not use it for validation or side effects; put those in a step.

## Conditions

```ts
const discounted = when("is-vip", input, (i) => i.isVip)
  .then(() => {
    return applyVipDiscountStep()
  })
```

- `when` takes data plus a predicate evaluated at runtime.
- `then` may only contain steps and `transform`, not `if`, loops or mutation.
- There is no `else`; write a second `when` with the negated predicate.
- Give the block an explicit name when `then` returns something other than a step result, otherwise a random name may be generated.
- A step inside an untaken branch does not run and produces no side effects.

## Parallel and sequential steps

Independent steps can run in parallel when the SDK expresses it; dependent steps stay sequential because their inputs reference earlier outputs. Parallelism is about latency, not about removing ordering guarantees you still need. If two steps touch the same resource, serialize them or use a lock.

## Nested workflows

```ts
const nested = otherWorkflow.runAsStep({ input: { id } })
```

- A nested workflow runs as a step and participates in compensation.
- Locks acquired by the nested workflow with `acquireLockStep` are **not** acquired when it runs nested. The parent must acquire and release the same lock around it.
- Nested long-running workflows make the parent long-running.
- Watch transaction size: deep nesting multiplies stored step state.

## Reusing a step

The same step can appear multiple times. Give each usage a distinct configuration or step name when stored execution state or debugging must distinguish them. Do not assume two usages share a result; each invocation returns its own.

## Hooks

- Consume a core hook in `src/workflows/hooks/*.ts`: `coreWorkflow.hooks.hookName(handler, compensation?)`.
- A hook accepts exactly one handler; a second registration does not replace the first reliably.
- Hook handlers are steps: they receive hook input plus `{ container }`, and may return a `StepResponse` with compensation data.
- Expose a hook in your own workflow when other teams must extend it, rather than asking them to fork the workflow.

## Review checklist

- Every step has one responsibility and one compensation where it has a side effect.
- No runtime logic in the constructor.
- Inputs and outputs are typed and validated at the boundary.
- Conditions, transforms and nested calls use SDK helpers.
- Locks are acquired at the level that actually runs the step.
- The flow has an integration test for success and failure.
