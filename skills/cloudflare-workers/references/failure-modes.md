# Failure modes

## When to load this reference

Load when a Worker deploy fails, a limit is hit, a binding resolves to the wrong resource, or behavior changed after a configuration edit.

## Resource limits

| Symptom | Cause | Recovery |
|---|---|---|
| Error 1102 `exceededCpu` | CPU-heavy loop, parsing, large crypto, synchronous work | Profile, move work to a Queue or Durable Object, cache, raise `cpu_ms` only with justification |
| Error 1102 `exceededMemory` | Buffering large bodies or objects | Stream with `TransformStream`, store blobs in R2, release references |
| Error 10021 startup | Expensive top-level initialization | Lazy-init, split the Worker, move work to build time |
| Subrequest failures | Fetch loops, redirect chains, too many binding calls | Batch, cache, deduplicate, raise the limit deliberately |
| Slow first request | Cold isolate plus heavy startup | Measure startup time, reduce bundle and global work |

## Configuration and bindings

- **`env.X` undefined:** binding missing from this environment (bindings do not inherit) or the wrong config file is being used.
- **Wrong resource:** a staging Worker bound to a production namespace ID. Check IDs against the dashboard.
- **Stale binding value:** an isolate reused after a binding-only deploy. Do not cache binding-derived clients in global scope; redeploy or wait for isolate turnover.
- **Secret missing:** `wrangler secret put` was not run for this Worker or environment.
- **Config drift:** dashboard edits overwritten by the next deploy. Decide which side is authoritative.

## Routing

- A route pattern shadows another Worker or the origin.
- `workers_dev` is still enabled, exposing a second public URL.
- A custom domain certificate is not yet active.
- Same-zone `fetch()` to a route fails; use a service binding or custom domain.
- `wrangler dev --remote` route limits are exceeded.

## Compatibility regressions

- Behavior changes after a `compatibility_date` bump (streams, fetch, Node compatibility).
- A flag enabled by date changes global behavior.
- Recovery: roll back the date or flag, read the compatibility flags page, fix, retest, redeploy.

## Deploy and rollback

- **Bad deploy:** roll back with `wrangler rollback`, verify the route, then debug from the failed version.
- **Rollback incomplete:** deployment propagation is not instant; confirm with a request and version evidence.
- **Data rollback impossible:** a migration already ran. Code rollback may be unsafe; plan a forward fix or restore the data separately.
- **Version pruned:** older than 30 days and outside the 100 most recent. Keep an export or re-deploy from source.

## Security failures

- Secret committed in `vars` or source.
- Binding grants access to all tenants' data.
- Preview or `workers.dev` URL exposed unintentionally.
- Overly broad `ctx.passThroughOnException()` bypasses intended protection.

## Reporting

State the Worker name, environment, version ID, time, error code, evidence and action. Mark anything not verified. Never claim a deploy or rollback succeeded without a request that shows it.
