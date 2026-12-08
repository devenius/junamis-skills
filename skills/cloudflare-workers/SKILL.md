---
name: cloudflare-workers
description: "Build, configure and ship Cloudflare Workers: the isolate runtime and its execution model, compatibility dates and flags, bindings declared in Wrangler configuration, module (ESM) format, CPU and memory limits, routes and custom domains, and versioned deployment with rollback. Use when writing or reviewing Worker code, changing wrangler.jsonc or wrangler.toml, debugging a CPU or startup limit, or planning a safe deploy and rollback."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cloudflare
  category: infrastructure-devops
  kind: capability
---

# Cloudflare Workers

## Purpose and activation

Outcome: a Worker whose runtime behavior is understood, whose configuration is explicit, whose limits are measured rather than assumed, and whose deployment has a tested rollback path.

Activate when:

- You write, review or debug Worker code (`fetch`, `scheduled`, Queue consumer, Durable Object, RPC entrypoints).
- You change `wrangler.jsonc`/`wrangler.toml`: bindings, routes, environments, compatibility date or limits.
- A Worker hits a CPU, memory, startup, subrequest or size limit, or behaves differently after a compatibility-date change.
- You must deploy, do a gradual rollout, or roll back.
- You need to decide between a Worker, a static asset, a Durable Object or an external origin.

## When not to use

- **The task is DNS, TLS, cache, WAF or tunnels as the main concern.** Use `cloudflare-network`.
- **The task is choosing or designing KV, R2, D1, Queues or Durable Object storage.** Use `cloudflare-storage`; this skill covers the binding and runtime side.
- **The task is account, zone, token or plan structure.** Use `cloudflare`.
- **The task is Hono routing, middleware or its Workers adapter.** Use `hono*`; this skill covers the runtime and deployment.
- **The task is frontend framework structure or rendering.** Use `frontend*`.
- **The task is application authorization, secrets management or threat modelling.** Use `authentication*` and `security*`.
- **A production deploy is requested without approval or a rollback plan.** Stop and require both.

## Project discovery

Wrangler 4.171.1 was current when this skill was written (2026-12-07). Verify the installed version and the configuration reference at the moment of use; Wrangler majors rename keys.

| Area | What to find |
|---|---|
| CLI and runtime | `wrangler --version`, Node.js version, package manager, `compatibility_date` and `compatibility_flags`, `main` entrypoint. |
| Config file | `wrangler.jsonc`, `wrangler.json` or `wrangler.toml`; `name`, `account_id`, environments, and whether generated IDs are committed. |
| Module format | ES module (`export default { fetch }`) or legacy service-worker (`addEventListener`); whether the project uses a framework adapter or Vite plugin. |
| Bindings | Every binding in the config and in `env`: KV, R2, D1, Queues, Durable Objects, service bindings, vars, secrets, AI, Hyperdrive. |
| Routes | `workers.dev`, routes with `zone_name`/`zone_id`, custom domains, and which hostnames each environment serves. |
| Limits | Plan (Free or Paid), CPU limit setting, observed CPU and memory, subrequests, bundle size, startup time. |
| State and migrations | Durable Object class exports or legacy `migrations`, and whether storage state is versioned separately. |
| Observability | `wrangler tail`, Workers Logs, Logpush, Tail Workers, sampling, and where logs are retained. |
| Deployment | Current deployment, version IDs, traffic split, rollback candidates, and who approves. |
| Acceptance | The measurable outcome, the test URL, the expected status/body, and the rollback trigger. |

## Workflow

1. **Establish the runtime contract.** Read `compatibility_date`, flags and the installed Wrangler. Do not bump the date casually; it can change runtime behavior.
2. **Map bindings.** List every binding, its product, its environment and what data it reaches. A binding is a permission.
3. **Design the handler.** Keep `fetch`, `scheduled`, queue and Durable Object handlers small; move I/O per request, not into global scope.
4. **Develop locally.** `wrangler dev` simulates bindings locally by default; remote bindings reach real resources. Never point local development at production data.
5. **Measure limits.** CPU time excludes network waits. Watch CPU, memory, subrequests and startup time; stream large bodies instead of buffering.
6. **Configure routes.** Choose custom domain, route or `workers.dev` deliberately; `workers.dev` is treated as a Free website and is not for business-critical production.
7. **Review the diff.** Config, code, bindings and compatibility changes together. Look for secrets, widened bindings and accidental environment changes.
8. **Deploy safely.** Upload a version, test it on a version URL, then promote or do a gradual deployment. Know the exact rollback command.
9. **Verify and report.** Exercise the real route, check logs, and state the version deployed, the evidence, and the remaining risk.

### Configuration baseline

A minimal Module Worker configuration:

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "my-worker",
  "main": "src/index.ts",
  "compatibility_date": "2026-12-08",
  "observability": { "enabled": true },
  "kv_namespaces": [{ "binding": "KV", "id": "<NAMESPACE_ID>" }]
}
```

- `name`, `main` and `compatibility_date` are the minimum to deploy; `main` is optional for an assets-only Worker.
- Cloudflare recommends `wrangler.jsonc` for new projects; `wrangler.toml` is still supported (since Wrangler 3.91.0) and both express the same configuration.
- Bindings are non-inheritable: an environment must declare its own KV, R2, D1, Queue and Durable Object bindings. `vars` behaves the same way.
- Treat the config file as the source of truth; dashboard edits are drift.

### Module format

- Prefer ES modules: `export default { async fetch(request, env, ctx) { ... } }`.
- Named exports cover Durable Objects (`export class MyDO extends DurableObject`), Workflows and RPC entrypoints.
- The legacy service-worker format (`addEventListener("fetch", ...)`) has different semantics for global scope and subrequests; do not mix formats in one Worker.
- `env` is passed to handlers, is a property on entrypoint classes, and can be imported from `cloudflare:workers`. Use `ctx.waitUntil()` for work that must outlive the response, up to 30 seconds after it.

### Runtime model

- Workers run in V8 isolates, not containers. An isolate can be evicted at any time, so do not keep authoritative mutable state in global scope.
- One isolate may serve many concurrent requests in a single event loop. Other requests can interleave at `await` points.
- A Worker must parse and run its global scope within the startup limit; expensive top-level work causes `Script startup exceeded CPU time limit`.
- Because a deploy that changes only bindings may reuse existing isolates, avoid caching binding-derived clients in global scope.

### Limits that bind in practice

| Limit | Behavior |
|---|---|
| CPU time | Free 10 ms; Paid configurable up to 5 minutes, default 30 s. Network waits do not count. |
| Memory | 128 MB per isolate. Stream instead of buffering. |
| Subrequests | 50 free, 10,000 paid by default, configurable. Every redirect hop counts. |
| Simultaneous connections | Six waiting for response headers per request; queue the rest. |
| Worker size | 64 MiB uncompressed. |
| Startup time | 1 second to evaluate global scope. |
| Requests | 100,000/day on Free, then error 1027 (fail open or closed per route). |

Exceeding CPU or memory returns error 1102 (`Worker exceeded resource limits`). Confirm current values on the limits page; they change.

### Routes

- **Custom Domain:** the Worker is the origin for a hostname; no DNS or certificate work; callable from the same zone.
- **Route:** a URL pattern inside a zone, with an origin behind it; cannot be the target of a same-zone `fetch()`.
- **`workers.dev`:** automatic subdomain for quick starts; disable it for production when routes exist.
- **Service bindings:** Worker-to-Worker calls without the public internet; prefer them over same-zone fetches.

### Versions and rollback

- Every code, config, binding or compatibility change creates a version. A deployment decides which version serves traffic.
- Versions are retained for 30 days or the 100 most recent (plus any deployed version). Rollback is limited to those 100.
- Storage state (KV, R2, D1, Durable Objects) is not versioned with the Worker. A rollback of code does not roll back data or schema.
- Gradual deployments can split traffic between two versions; version overrides can pin a request for smoke testing.
- Rollback before debugging a bad deploy, especially when the change touched bindings or compatibility settings.

## Correctness, security and operations

**Correctness**

- Keep the compatibility date current and test before bumping it. An API upload without a compatibility date defaults to the oldest behavior (2021-11-02).
- Do not rely on global mutable state; an isolate can be evicted or shared across requests.
- Use `ctx.waitUntil()` for post-response work and accept that it is bounded.
- Handle retries and idempotency for Queue consumers and Durable Object RPC.

**Security**

- Bindings are permissions. Scope each binding to the environment and tenant it needs.
- Store secrets as Worker secrets, not `vars` or source. Never print their values.
- Validate and limit request bodies; the Worker can be a denial-of-service target as much as the origin.
- Set `workers_dev` and preview URLs deliberately; an unexpected public URL is an exposure.
- Deploys are production changes: require approval and a rollback.

**Operations**

- Enable observability and know where logs go; `wrangler tail` is live, not retained history.
- Track version IDs and who deployed them.
- Watch CPU and startup time after dependency changes; bundle size and top-level initialization are the usual culprits.
- Use environments or separate accounts for staging; a shared `--env` is not isolation by itself.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| CPU limit | Error 1102, `exceededCpu` | Profile, move work off the request path, raise `limits.cpu_ms` only if justified |
| Memory limit | Error 1102, `exceededMemory` | Stream bodies, avoid large objects, store data in KV/R2/D1 |
| Startup limit | Deploy rejected, error 10021 | Reduce top-level work, split the Worker, lazy-initialize |
| Subrequest exhaustion | Fetch failures late in a request | Batch, cache, reduce redirects, or raise the limit deliberately |
| Compatibility regression | Behavior changes after a date bump | Roll back the date, read the compatibility flags page, fix and retest |
| Binding misconfiguration | `env.X is undefined` or wrong data source | Compare config with dashboard; bindings do not inherit into environments |
| Route shadowing | The wrong Worker or origin answers | List routes per zone; remove overlaps; verify with response headers |
| Stale isolate | Old binding value after a config change | Restart or redeploy; stop caching binding-derived clients globally |
| Bad deploy | Errors after `wrangler deploy` | `wrangler rollback` to the previous version, then diagnose |
| Unverified claim | "It is deployed and works" without a request | Withdraw; show the URL, version and response |

## Verification and completion criteria

```bash
wrangler --version
wrangler whoami
wrangler deploy --dry-run --outdir dist   # bundle size and config validation
wrangler dev                             # local runtime, simulated bindings
wrangler versions list
wrangler deployments list
wrangler tail <worker>
curl -sSI https://<route>/<path>          # after deploy
wrangler rollback [<version-id>]
```

Complete when:

1. Wrangler version, compatibility date and flags, and module format are recorded.
2. Every binding is listed with its product, environment and data scope.
3. Observed CPU, memory, subrequests, bundle size and startup time are within limits, or the limit risk is stated.
4. Routes are deliberate, `workers.dev` exposure is decided, and the deployed version ID is recorded.
5. The deploy was approved, the rollback path is known, and the live URL was exercised with evidence.
6. No secret was printed, no production data was used in tests, and remaining risk is written down.

## Related first-party skills

- `cloudflare`: family entry for account, zone and trust-boundary questions.
- `cloudflare-storage`: choosing KV, R2, D1, Queues or Durable Objects before binding them.
- `cloudflare-network`: DNS, cache, WAF and tunnel behavior around the Worker's route.
- `hono`, `hono-routing`, `hono-runtime`, `hono-security-testing`: application framework behavior on Workers.
- `frontend`, `frontend-architecture`: what the Worker renders or serves.
- `security-secrets`, `authentication-authorization`: secret handling and access control in the Worker.
- `observability`, `observability-logging`: retained logs, metrics and traces beyond `wrangler tail`.
- `devops-deployment`, `devops-infrastructure`, `terraform-changes`: delivery and infrastructure-as-code review.

## External recommendations

None apply to this capability. Cloudflare's own agent guidance belongs to the family entry (`cloudflare-official` in `catalog/external-skills.yaml`); it is optional and never bundled. The first-party fallback is this skill and its references.

## Sources

- Cloudflare, Wrangler: https://developers.cloudflare.com/workers/wrangler/ — opened 2026-12-08.
- Cloudflare, Wrangler configuration: https://developers.cloudflare.com/workers/wrangler/configuration/ — opened 2026-12-08.
- Cloudflare, Compatibility dates: https://developers.cloudflare.com/workers/configuration/compatibility-dates/ — opened 2026-12-08.
- Cloudflare, Bindings: https://developers.cloudflare.com/workers/runtime-apis/bindings/ — opened 2026-12-08.
- Cloudflare, How Workers works: https://developers.cloudflare.com/workers/reference/how-workers-works/ — opened 2026-12-08.
- Cloudflare, Limits: https://developers.cloudflare.com/workers/platform/limits/ — opened 2026-12-08.
- Cloudflare, Routes and domains: https://developers.cloudflare.com/workers/configuration/routing/ — opened 2026-12-08.
- Cloudflare, Versions and deployments: https://developers.cloudflare.com/workers/versions-and-deployments/ — opened 2026-12-08.
- Wrangler 4.171.1 release notes (2026-12-07): https://github.com/cloudflare/workers-sdk/releases/tag/wrangler%404.171.1 — opened 2026-12-08.

Wrangler, the Workers runtime and its limits change frequently. No Worker was deployed for this revision.

## Reference map

| File | Load when |
|---|---|
| [Runtime and bindings](references/runtime-and-bindings.md) | You are writing handlers or declaring and debugging bindings. |
| [Wrangler and configuration](references/wrangler-and-configuration.md) | You are editing configuration, environments, routes or compatibility settings. |
| [Deployment and rollback](references/deployment-and-rollback.md) | You are shipping, doing a gradual rollout, or recovering from a bad deploy. |
| [Failure modes](references/failure-modes.md) | A CPU, memory, startup, binding, route or deploy failure is in front of you. |
| [Sources](references/sources.md) | You need the source register and the version caveats. |
