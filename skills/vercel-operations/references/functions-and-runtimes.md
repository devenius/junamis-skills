# Functions and runtimes

Load when diagnosing function limits, choosing a runtime, or sizing memory, duration and bundle.

## Execution model

Vercel Functions are serverless request handlers. On Fluid compute (default for new projects) an instance handles multiple concurrent requests, scaling automatically. Billing is Active CPU plus provisioned memory plus invocations.

Lifecycle: a request starts or reuses an instance, the code runs within a configured region and memory, the response is sent, and idle instances are paused then archived. An archived function is unarchived on the next request, adding at least about a second to the cold start.

Read-only filesystem with writable `/tmp` (up to 500 MB per instance, not shared and not durable). Do not use it for persistence.

## Runtime selection

| Need | Prefer | Reason |
|---|---|---|
| Full Node APIs, filesystem read, native modules, large bundle | Node.js | Full runtime, 250 MB uncompressed |
| Lowest latency for lightweight Web-API code near the user | Edge | Runs closest to the request |
| Python ASGI/WSGI (FastAPI, Flask, Django) | Python | Native support, 500 MB bundle |
| Other languages | Bun, Go, Rust, Ruby, Wasm | Official runtimes |
| Arbitrary image | Container | OCI image (Beta at authoring) |

Official guidance recommends Node.js over Edge for performance and reliability, and recent Next.js versions drop `runtime = 'edge'`. Choose Edge only for a stated reason and record it.

## Limits (verify per plan)

- Memory/CPU: Hobby 2 GB/1 vCPU; Pro and Enterprise up to 4 GB/2 vCPU.
- Duration: Hobby 300s; Pro and Enterprise 300s default, 800s max, 1800s beta with conditions.
- Bundle: 250 MB uncompressed (500 MB Python); large functions 5 GB beta with Fluid compute and Active CPU.
- Request body: 4.5 MB default; 20 MiB beta with Fluid compute, 4 GB memory and an environment flag. Edge and Routing Middleware keep 4.5 MB.
- File descriptors: 1024 shared across concurrent executions.
- Edge code size: plan-dependent (1/2/4 MB compressed at authoring).
- Environment variables: 64 KB total per deployment; 5 KB per variable on Edge.

These values were documented at authoring and change. Always confirm on the limits page.

## Diagnosing a limit problem

1. Read the error code: `504 FUNCTION_INVOCATION_TIMEOUT`, `413 FUNCTION_PAYLOAD_TOO_LARGE`, OOM, or a build-time bundle error.
2. Check configured memory and maximum duration for the route.
3. Inspect the runtime log for where time is spent: cold start, execution, downstream I/O.
4. For bundle errors, set `VERCEL_ANALYZE_BUILD_OUTPUT=1` to list function sizes and largest files, then exclude or remove the cause.
5. For memory, measure actual peak use before raising.

## Reducing pressure

- Move slow work out of the request path (queues, workflows, background processing with `waitUntil`).
- Stream responses instead of buffering.
- Cache expensive reads at the runtime cache.
- Trim dependencies and static assets traced into the bundle.
- Lower maximum duration and memory where safe to control cost.
- Use ISR or static output for content that need not be dynamic.

## Regions

Functions run in one region by default (`iad1`), configurable. Pro and Enterprise can use multiple regions. Place functions near the data they query; cross-region calls add latency and often cost. Node.js failover regions can be configured in `vercel.json`.
