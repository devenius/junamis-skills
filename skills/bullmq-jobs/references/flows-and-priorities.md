# Flows and priorities

## When to load this reference

Load when a job depends on other jobs, when work spans several queues, or when some jobs must be processed before others. Load it before using priorities as a scheduling mechanism or a flow as a transaction.

## Parent-child flows

```ts
const flow = new FlowProducer({ connection });

await flow.add({
  name: 'publish-page',
  queueName: 'publish',
  data: { pageId },
  children: [
    { name: 'render', queueName: 'render', data: { pageId } },
    { name: 'index', queueName: 'search', data: { pageId } },
  ],
});
```

The flow is added as one producer operation; the parent remains in `waiting-children`. Children become eligible immediately. The parent moves to `wait` only after every child completes successfully.

| Property | Behavior | Design consequence |
|---|---|---|
| Parent state | `waiting-children` until all children complete | Parent age is a useful alert signal |
| Queue scope | Children may be in different queues | Each queue needs its own workers and capacity plan |
| Failure | A failed child blocks the parent by default | Define retry and failure propagation per child |
| Atomicity | The flow is added as one operation; the business work is not atomic | Do not treat the flow as a database transaction |
| Retries | A child can retry while the parent waits | Child processors need their own idempotency |
| Depth | Trees of arbitrary depth | Deep trees are harder to observe; keep them shallow |

### Failure propagation

- Default: a child that exhausts attempts prevents the parent from running.
- The documented fail-parent and continue-parent controls change the outcome; confirm the exact option names and version in the installed SDK.
- Ignoring a child dependency lets the parent run early; use it only when the parent can tolerate missing output.
- Removing a dependency changes the flow after creation; audit it as a data change.

Design the parent to be idempotent too. If the parent is retried after a partial run, it may see children already complete and must not repeat irreversible side effects.

## FlowProducer versus Queue.add

| Use | API | Why |
|---|---|---|
| One independent job | `queue.add` | Simplest contract |
| Bounded batch of independent jobs | `queue.addBulk` | Fewer round trips, same semantics |
| Parent waits for children | `FlowProducer.add` | Dependency tracking and `waiting-children` |
| Children across queues | `FlowProducer.add` | One atomic flow definition |
| Fan-out with no join | Several `queue.add` calls | No unnecessary parent state |

Do not build a flow for jobs that merely start at the same time. A flow adds dependency records, parent state and failure-propagation rules that must be operated.

## Priorities

- Range: 1 to 2,097,151. Lower number means higher priority.
- `0` (or no priority) is processed before prioritized jobs.
- Adding a prioritized job costs more than a FIFO add, roughly logarithmic in the prioritized set size per the documentation.
- Priority applies when the job is waiting. It does not preempt an active job.
- Retried jobs return to the prioritized state and respect priority.

| Class | Example value | Use |
|---|---|---|
| Interactive | 1–10 | User-visible work with a short deadline |
| Normal | 100 | Default business processing |
| Bulk | 10,000+ | Backfills and exports |

Keep classes few and stable. Per-tenant priority numbers cause starvation and make capacity planning impossible. If fairness by tenant is required, that is a partitioning problem, not a priority-number problem; BullMQ Pro groups or separate queues are the usual alternatives.

## Ordering

BullMQ is FIFO within the waiting list and priority class, but concurrency means completion order is not guaranteed. If order matters, name the key and the serialization mechanism:

- use one queue with global concurrency 1 for a strict global order, accepting low throughput;
- use a per-key lock or a single job that processes an ordered batch;
- use separate queues for independent ordering domains.

Do not claim ordering from a queue that runs several jobs concurrently.

## Checklist

- [ ] Every flow has a named owner and a bounded depth.
- [ ] Child and parent processors are independently idempotent.
- [ ] Failure propagation is explicit for each child.
- [ ] `waiting-children` age is monitored.
- [ ] Priority classes are few, documented and non-starving.
- [ ] Ordering claims match the actual concurrency model.
- [ ] Flows are not used as a substitute for a transaction.

## Sources

- BullMQ documentation, "Flows" — https://docs.bullmq.io/guide/flows/ — accessed 2026-12-08.
- BullMQ documentation, "Get flow tree" — https://docs.bullmq.io/guide/flows/get-flow-tree — accessed 2026-12-08.
- BullMQ documentation, "Fail parent" and "Continue parent" — https://docs.bullmq.io/guide/flows/fail-parent and https://docs.bullmq.io/guide/flows/continue-parent — accessed 2026-12-08.
- BullMQ documentation, "Prioritized jobs" — https://docs.bullmq.io/guide/jobs/prioritized — accessed 2026-12-08.
- BullMQ documentation, "Architecture" (job states) — https://docs.bullmq.io/guide/architecture — accessed 2026-12-08.
