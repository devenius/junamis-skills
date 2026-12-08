# Runtime and bindings

## When to load this reference

Load when writing or reviewing Worker handlers, when `env` is undefined or points at the wrong resource, or when reasoning about isolates and global state.

## Execution model

- Workers run in V8 isolates. An isolate may host many Workers and many concurrent requests.
- JavaScript is single-threaded per isolate; requests interleave at `await` points. Do not assume a request runs to completion before another starts.
- Isolates can be evicted for resource pressure, limits, or runtime updates. Global mutable state is a cache, never a source of truth.
- Global scope is evaluated once per isolate and must finish within the startup limit (1 second). Keep it cheap.
- An isolate may be reused across a binding-only deploy, so a client built from an old binding value can survive. Construct binding-derived clients per request.

## Handler shapes

```ts
export default {
  async fetch(request, env, ctx) {
    return new Response("ok");
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(doWork(env));
  },
  async queue(batch, env) {
    for (const message of batch.messages) {
      await handle(message.body);
      message.ack();
    }
  },
} satisfies ExportedHandler<Env>;
```

- `ctx.waitUntil()` keeps work alive after the response, up to 30 seconds.
- `ctx.passThroughOnException()` can fail open to the origin; use it only with a deliberate availability decision.
- Durable Objects and Workflows are exported classes, not object methods.

## Bindings are permissions

Every binding grants the Worker access to a resource. Treat the set as an access-control list.

| Binding | Reaches | Watch |
|---|---|---|
| KV namespace | One namespace | Shared between environments if the ID is shared |
| R2 bucket | One bucket | Public access is separate from the binding |
| D1 database | One database | Writes go to the primary |
| Queue producer/consumer | One queue | Consumer retries and dead letters |
| Durable Object namespace | All objects of one class | A hot object is a bottleneck |
| Service binding | Another Worker | Environment of the target |
| `vars` | Plain configuration | Not secret |
| Secrets | Secret values | Never print them |
| Hyperdrive | External database via pool | Connection limits |

Rules:

- One binding per environment and tenant boundary where possible.
- Do not reuse a production namespace ID in staging.
- Inspect the config and the dashboard; a binding can be added outside the repository.
- Removing a binding can break code silently; grep before deleting.

## Accessing `env`

- Handler argument: `fetch(request, env, ctx)`.
- Class property: `this.env` in `DurableObject` and `WorkerEntrypoint`.
- Import: `import { env } from "cloudflare:workers"` for deep call sites and top-level initialization. I/O is still disallowed outside a request context.

## Limits that shape code

| Constraint | Implication |
|---|---|
| CPU time, not wall time | `await fetch()` is cheap; parsing and loops are not |
| 128 MB memory | Stream; avoid buffering large bodies |
| Six simultaneous connections waiting for headers | Parallel fetches queue beyond six |
| Subrequest cap | Redirect chains and binding calls count |
| No shared state across isolates | Use Durable Objects or storage for coordination |

## Local development

- `wrangler dev` simulates bindings locally and persists local state between runs.
- Remote bindings reach real resources; use non-production resources only.
- `wrangler dev --remote` has its own route limits. Check before relying on it.
- Local storage is not production data and does not prove production behavior.
