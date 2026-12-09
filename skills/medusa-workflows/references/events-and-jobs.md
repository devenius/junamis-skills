# Events and jobs

## When to load this reference

Load when work should happen after a commerce operation, when a subscriber or scheduled job is not running, or when deciding between a hook, an event and a job.

## Choosing the mechanism

| Need | Mechanism | Why |
|---|---|---|
| Custom logic inside the same operation, must affect its result | Workflow hook | Runs inside the workflow and participates in compensation |
| Reaction after the operation, must not affect it | Subscriber + event | Runs outside the original flow |
| Recurring or time-based work | Scheduled job | Cron-like execution while the app runs |
| Work that must outlive the process or retry for days | Long-running workflow | Durable execution via the workflow engine |

The docs state it directly: use a hook when the action is integral to the main flow, and a subscriber when it is not.

## Subscribers

A subscriber lives in `src/subscribers/*.ts` and exports:

```ts
import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"

export default async function orderPlaced({ event: { data }, container }: SubscriberArgs<{ id: string }>) {
  await sendConfirmationWorkflow(container).run({ input: { id: data.id } })
}

export const config: SubscriberConfig = { event: "order.placed" }
```

- `event.data` is the payload; `container` resolves services and runs workflows.
- `event` may be a single name or an array of names.
- A subscriber has no impact on the operation that emitted the event. It must therefore be idempotent: the event can be delivered more than once.
- The subscriber runs in the worker process in production worker mode, not in the request process.
- Prefer running a workflow from the subscriber over writing business logic inline.

## Emitting events

- Core commerce operations emit documented events such as `order.placed` and, since v2.18.0, `reservation-item.created`.
- Custom events can be emitted from workflows and services. Emit them from a step so the event is part of the workflow's durable execution.
- An event emitted mid-workflow is only delivered after the workflow succeeds; a failed workflow emits nothing. Do not rely on an event as a rollback signal.
- Event priority exists as a documented subscriber/event configuration; check the current reference for the exact option name.
- The Event Module is an infrastructure module: the local provider is for development, Redis for production. A custom provider is possible.

## Scheduled jobs

```ts
import type { MedusaContainer } from "@medusajs/framework/types"

export default async function syncJob(container: MedusaContainer) {
  await syncWorkflow(container).run()
}

export const config = {
  name: "sync-products",
  schedule: "0 0 * * *",
}
```

- Files live in `src/jobs`; `name` must be unique and `schedule` is a cron expression.
- The function receives the container, and since v2.17.0 a context with `scheduledFor`.
- Do not disable a job by deleting its `config` while leaving the file in `src/jobs`; move the file out instead.
- Jobs run in the worker in production worker mode.
- Interval and execution-number options exist in dedicated references; read them for the installed version instead of assuming defaults.
- Keep jobs idempotent: overlapping runs, retries and multiple workers can execute the same logical work.
- Prefer a thin job that runs a workflow; do not embed long business logic in the job function.

## Operational checks

- Worker mode configured (`shared` locally, `server` + `worker` in production).
- Event and workflow engine providers configured for production.
- Subscriber registered and its event actually emitted.
- Job unique name, cron expression and timezone expectation.
- Logs visible in the worker process, not only the server.
- Idempotency key or dedupe for every event and job effect.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Event emitted, handler silent | Worker not running, wrong event name, subscriber not loaded |
| Handler runs twice | Duplicate delivery without idempotency |
| Job never fires | Cron invalid, file outside `src/jobs`, worker disabled |
| Job fires twice | Multiple workers or overlapping schedule |
| Hook never runs | Workflow not the one being executed, or hook consumed elsewhere |
| Event not emitted after failure | Events emit only on successful completion |

See the official troubleshooting guides for subscribers and scheduled jobs in `sources.md`.
