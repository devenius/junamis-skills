---
name: vercel-operations
description: "Operate Vercel Functions and the delivery layer: function limits (duration, memory, bundle, request body), Edge versus Node.js runtime choice, CDN/ISR/runtime cache boundaries, observability with logs and traces, cost from Active CPU and provisioned memory, and incident response with rollback. Use when a Vercel app is slow, erroring, stale, expensive or over quota, or when runtime and caching behavior must be reasoned about. Read-only; the user changes and applies."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vercel
  category: infrastructure-devops
  kind: capability
---

# Vercel operations

## Purpose and activation

Outcome: a Vercel runtime whose limits are understood, whose runtime choice is justified, whose caching layers are deliberate, whose behavior is observable, whose cost is explained, and whose incident has a known rollback.

Activate when:

- A Function times out, runs out of memory, exceeds bundle size or rejects a large request body.
- Edge versus Node.js runtime must be chosen, or code fails on one of them.
- Content is stale, inconsistent or regenerating wrongly, and the CDN/ISR/runtime cache boundary must be worked out.
- Latency, errors or cold starts must be investigated with logs, traces or metrics.
- Usage or cost is rising, or a plan quota is near its limit.
- A production incident needs triage, mitigation and rollback.

## When not to use

- **The task is build settings, output, monorepo roots, environment variables, domains or rollback mechanics.** Use `vercel-deployment`.
- **The task is the platform model or child selection.** Use `vercel`.
- **The task is Next.js caching or rendering semantics.** Use `nextjs-caching` or `nextjs-rendering`; this skill covers the Vercel delivery layer.
- **The task is generic application performance profiling.** Use `performance` or `frontend-performance`.
- **The task is SLO design or incident process beyond Vercel.** Use `reliability`, `reliability-incident-response` or `reliability-rollback`.
- **The task is cost as a provider-wide question.** Use `cloud-cost` or `devops-cost`.
- **The request is to change configuration or code now.** This skill is read-only; the user performs the change.

## Project discovery

Vercel CLI `latest` was 68.9.0 at authoring (Node.js >= 20). Verify with `vercel --version`. Runtime limits and plan features change; read the current limits and pricing pages for the plan in scope.

| Area | What to find |
|---|---|
| Plan | Hobby, Pro or Enterprise; this sets memory, duration, regions, edge bundle size and observability features. |
| Functions | Which routes are Functions, their framework, runtime, region, memory, maximum duration and bundle size. |
| Runtime | Node.js, Edge, Python, Bun, Go, Rust, Ruby, Wasm or Container; framework version. |
| Regions | Default region (`iad1` unless changed), additional regions, failover configuration, data location. |
| Caching | Which layers apply: CDN, ISR, runtime cache, image cache; revalidation triggers and tag scope. |
| Observability | Runtime logs retention, Observability and Observability Plus, Analytics, Speed Insights, drains, tracing. |
| Usage and cost | Active CPU, provisioned memory, invocations, fast data transfer, ISR reads and writes, plan allowances and billing owner. |
| Acceptance | The measurable target (latency, error rate, cost), the observation window and the rollback target. |

Do not infer limits, prices or runtime support from memory. If usage data or logs are unavailable, record the gap.

## Workflow

1. **Discover.** Identify the plan, the Function(s), runtime, region, configured memory and duration, and the caching layers in play.
2. **Baseline.** Capture current latency, error rate, invocation and cost metrics, and the production deployment and its rollback target.
3. **Bound.** Confirm the task is operations, not deployment or framework. Name the owning skill for anything else.
4. **Diagnose with evidence.** Use runtime logs, traces and Observability to separate cold start, execution, downstream I/O and caching effects.
5. **Choose the smallest fix.** Adjust configuration within plan limits, change runtime only with a reason, or adjust caching deliberately.
6. **Verify.** Compare the same metric over the same window after the change. Record what was and was not measured.
7. **Report.** State the diagnosis, evidence, change, remaining risk, cost effect and rollback.

### Functions and limits

Limits are plan-dependent. At authoring, official documentation listed:

| Limit | Hobby | Pro and Enterprise |
|---|---|---|
| Memory / CPU | 2 GB / 1 vCPU default and max | 2 GB / 1 vCPU default, up to 4 GB / 2 vCPU |
| Maximum duration | 300s default and max | 300s default, 800s max, 1800s beta |
| Bundle size (uncompressed) | 250 MB (500 MB Python); large functions 5 GB beta | Same |
| Request body | 4.5 MB default; 20 MiB beta with conditions | Same |
| File descriptors | 1024 shared across concurrent executions | Same |

Verify these against the limits page; do not treat them as permanent. A timeout returns `504 FUNCTION_INVOCATION_TIMEOUT`; an oversized request returns `413 FUNCTION_PAYLOAD_TOO_LARGE`.

Functions run on Fluid compute (default for new projects): pay for Active CPU and provisioned memory time, with automatic concurrency. A read-only filesystem has writable `/tmp` up to 500 MB per instance, which is not durable. Idle functions are archived (about two weeks production, three days preview), lengthening the first cold start.

### Edge versus Node.js runtime

| Consideration | Edge | Node.js |
|---|---|---|
| Engine and APIs | V8 with a subset of Web APIs | Full Node.js |
| Filesystem | Not available | Read-only plus `/tmp` |
| Dynamic code (`eval`, `new Function`) | Not allowed | Allowed |
| Native modules | Limited | Supported |
| Bundle size limit | Plan-dependent (1/2/4 MB compressed at authoring) | 250 MB uncompressed |
| Region | Closest to request by default | Single configured region by default |
| Time to first byte | Must begin within 25s; stream up to 300s | Governed by max duration |

Official guidance recommends migrating from Edge to Node.js for performance and reliability, and recent Next.js versions no longer support `runtime = 'edge'`. Prefer Node.js unless a specific need (latency at the edge, lightweight Web-API code) justifies Edge, and state the reason.

### Caching and ISR boundaries

A request checks layers in order: CDN cache, ISR cache, runtime cache, image cache.

- **CDN**: `Cache-Control` or framework caching; the response is cached per region.
- **ISR**: prerendered pages in durable storage in one function region, regenerated on a schedule or on demand; stale-while-revalidate. Unaccessed entries expire after 31 days; revalidation purges all regions within about 300 ms; the cache is per-deployment.
- **Runtime cache**: data fetched inside Functions when the framework or code opts in.
- **Request collapsing**: concurrent misses for one path become one origin call.

Tag-based revalidation applies across domains and deployments in a project and environment; path-based or `x-prerender-revalidate` applies to the domain and deployment that triggered it. Purging one layer does not purge another.

### Observability

- Runtime logs are retained by plan (1 hour Hobby, 1 day Pro, 3 days Enterprise at authoring); build logs are kept with the deployment.
- Observability is available on all plans; Observability Plus adds metrics, longer retention and query on Pro and Enterprise.
- The CLI can query logs and metrics, for example `vercel logs requests --environment production --query 'httpStatus:500' --json` and `vercel metrics schema`.
- Traces can be captured (for example `vercel curl --trace --json /api/hello`) and exported through OpenTelemetry to an APM.
- Drains forward logs and traces to external systems when retention is insufficient.

### Cost

Function cost is Active CPU (only while code runs, not during I/O waits) plus provisioned memory (for the instance lifetime) plus invocations. Region choice changes the rate. Hobby includes allowances; Pro is billed on demand against a usage credit. Other cost drivers: fast data transfer, ISR reads and writes, image optimization, and build minutes. Do not quote rates from memory; read the pricing page. Reduce cost by lowering memory where safe, shortening maximum duration, caching, reducing invocations, and right-sizing regions.

### Incident and rollback

1. Confirm impact: error rate, latency, affected routes and regions, from logs and Observability.
2. Identify the last good deployment and whether it is still retained.
3. Mitigate: Instant Rollback to an eligible production deployment, or promote a known-good one. Remember auto-assignment is disabled after a rollback.
4. Communicate status, impact and the rollback target.
5. Investigate on a preview, not in production.
6. After recovery, record the timeline, cause, and what monitoring missed.

## Correctness, security and operations

**Correctness**

- Match the metric to the claim: a build success is not a runtime success, and a log line is not a trace.
- Reproduce on a preview with production-like configuration before changing production.
- Distinguish a cold start from slow execution and from slow downstream calls.

**Security**

- Never print environment variable values or tokens in logs or reports.
- Do not widen access to read logs; use the least role that can see them.
- Treat a preview that reaches production data as an exposure.

**Operations**

- Name the rollback target before any production change.
- Keep one change per measurement so the effect is attributable.
- Export evidence when log retention is short.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Timeout | `504 FUNCTION_INVOCATION_TIMEOUT` | Raise duration within plan, reduce work, stream, or use a workflow |
| Memory exhaustion | OOM errors | Raise memory within plan, reduce allocations |
| Oversized bundle | Build fails above limit | Exclude files, drop heavy dependencies, evaluate large functions |
| Large body rejected | `413 FUNCTION_PAYLOAD_TOO_LARGE` | Stream/chunk; evaluate the larger-body beta |
| Edge API missing | Import or runtime error | Remove unsupported API or move to Node.js |
| Cold start spike | High latency after idle | Reduce bundle, keep warm if justified, accept tradeoff |
| Stale content | Old page served | Identify layer; purge CDN or revalidate ISR |
| Cache stampede | Origin overload on a popular miss | Rely on request collapsing; slow revalidation |
| Cost spike | Usage above expectation | Attribute by route and region; cache or reduce |
| Quota reached | Deployments or usage blocked | Check usage; request increase or upgrade; reduce use |
| Bad release | Errors after promotion | Roll back to a retained deployment |

When blocked, report the missing plan feature, access or data; never invent a limit or price.

## Verification and completion criteria

Evidence is read-only: runtime logs, traces, Observability metrics, usage exports and the official docs. Record team, project, environment, route, window and date. Never claim an unrun query or benchmark passed.

Complete when:

1. Plan, Function(s), runtime, region and configured limits are stated.
2. The diagnosis is supported by named evidence, and the caching layers in play are identified.
3. The runtime choice is justified, or the change is limited to configuration within plan limits.
4. The cost effect and the rollback target are named.
5. No configuration, code or deployment was changed by this skill, and remaining risk and next owner are written down.

## Related first-party skills

- `vercel`: platform model and child selection.
- `vercel-deployment`: build, environments, domains and rollback mechanics.
- `nextjs-caching`, `nextjs-rendering`, `nextjs-performance`: Next.js semantics once the delivery layer is understood.
- `performance`, `frontend-performance`: generic performance method and budgets.
- `observability`, `observability-logging`, `observability-metrics`: telemetry design beyond Vercel.
- `reliability`, `reliability-incident-response`, `reliability-rollback`: SLOs and incident process.
- `devops-cost`, `cloud-cost`: cost reasoning at team and provider level.
- `security-secrets`: if secret handling is involved in logs or variables.

## External recommendations

None. Runtime tuning and cost analysis depend on the specific project, plan, region and traffic, so a generic external skill cannot carry the context. The first-party fallback is this skill with `vercel` and `vercel-deployment`. No third-party skills or scripts are bundled.

## Sources

- Vercel, Vercel Functions limits: https://vercel.com/docs/functions/limitations — accessed 2026-12-08.
- Vercel, Runtimes: https://vercel.com/docs/functions/runtimes — accessed 2026-12-08.
- Vercel, Edge runtime: https://vercel.com/docs/functions/runtimes/edge — accessed 2026-12-08.
- Vercel, Fluid compute pricing: https://vercel.com/docs/functions/usage-and-pricing — accessed 2026-12-08.
- Vercel, Caching: https://vercel.com/docs/caching — accessed 2026-12-08.
- Vercel, Incremental Static Regeneration: https://vercel.com/docs/incremental-static-regeneration — accessed 2026-12-08.
- Vercel, Observability: https://vercel.com/docs/observability — accessed 2026-12-08.
- Vercel, Limits: https://vercel.com/docs/limits — accessed 2026-12-08.
- Vercel, Instant Rollback: https://vercel.com/docs/instant-rollback — accessed 2026-12-08.
- Vercel CLI, npm registry latest: https://registry.npmjs.org/vercel/latest — `vercel` 68.9.0, checked 2026-12-08.

Limits, prices and runtime features change continuously. These pages were opened for this revision; no function was invoked and no metric was measured.

## Reference map

| File | Load when |
|---|---|
| [Functions and runtimes](references/functions-and-runtimes.md) | You are diagnosing limits, choosing Edge or Node.js, or sizing memory, duration and bundle. |
| [Caching and ISR](references/caching-and-isr.md) | Content is stale or inconsistent and you must identify the layer and revalidation scope. |
| [Observability and cost](references/observability-and-cost.md) | You are investigating latency, errors or spend, or setting up logs, traces and drains. |
| [Failure modes](references/failure-modes.md) | A timeout, memory, cache, cost or incident failure is in front of you. |
| [Sources](references/sources.md) | You need the dated register, version anchors or what was verified. |
