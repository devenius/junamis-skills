---
id: hono-runtime
status: planned
kind: capability
category: backend
family: hono
title: "adapters, bindings, platform limits and portability"
updated: 2026-12-07
---

# `hono-runtime` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own where and how a Hono application runs: adapter selection (Cloudflare Workers/Pages, Deno, Bun, Node.js, AWS Lambda, Vercel, Netlify, other), `c.env` bindings, platform storage/services, request/response limits, CPU/time limits, streaming, cold starts and portability. This capability answers "which Web APIs and bindings are actually available here, and what breaks when this code moves?"

It does not own route/middleware/validator mechanics (`hono-routing`), auth/CORS/error/testing policy (`hono-security-testing`), Cloudflare account operations (`cloudflare`) or generic deployment pipelines (`devops-deployment`). It owns the application-to-runtime boundary and the evidence for portability claims.

## Activation boundary

- Positive: "Our Hono app uses `fs` and `Buffer`; can it run on Cloudflare Workers?"
- Positive: "Type `c.env` for D1, KV and R2 bindings without using `any`."
- Positive: "The app works in `wrangler dev` but fails in production due to CPU or body limits."
- Positive: "Move this Hono service from Workers to Node.js with minimal changes."
- Positive: "Use `waitUntil` correctly for post-response work."
- Negative: "`c.get('tenant')` is undefined." — `hono-routing`.
- Negative: "Add JWT auth and CORS." — `hono-security-testing`.
- Negative: "Set up Cloudflare DNS, WAF and account roles." — `cloudflare`/platform operations.

## Topics to author

- Adapter matrix: Cloudflare Workers/Pages, Deno, Bun, Node.js `@hono/node-server`, AWS Lambda, Vercel, Netlify and custom adapters; entry-point shape, exports (`fetch`, `handler`), local tooling and production invocation.
- Web Standards surface: `Request`/`Response`, `fetch`, `URL`, `crypto`, `TextEncoder`, streams, `AbortSignal`, `FormData`; which Node.js globals are absent or polyfilled.
- Bindings: `c.env` typing with `Bindings`, Cloudflare KV/D1/R2/Durable Objects/Queues/Hyperdrive/service bindings, Deno/Bun/Node environment equivalents, secrets and local binding emulation.
- Environment separation: development versus production bindings, preview environments, local secrets, `.dev.vars`/`.env` handling and never committing secrets.
- Platform limits: CPU time, wall time, memory, request/response body size, subrequest limits, connection limits, stream duration and cold starts. Require the platform's current documented limits rather than assumptions.
- Background work: `c.executionCtx.waitUntil`, platform queues, scheduled handlers, and the difference between post-response work and durable jobs. Coordinate with `message-queues`/`cloudflare-workers`.
- Streaming: SSE/ReadableStream responses, backpressure, abort handling, proxy buffering and runtime support.
- Portability: identifying runtime-specific imports, Node-only packages, binding assumptions and global mutable state; testing a second adapter; documenting intentional coupling.
- Node compatibility: `nodejs_compat` flags, polyfills, package `exports` conditions, bundling and edge-safe dependencies.
- Observability and errors: platform logs, request IDs, uncaught errors, cold-start visibility, local-versus-production parity and safe error output.
- Testing: adapter-level tests, local runtime emulation, binding mocks/containers, limit tests and portability smoke tests.
- Deployment: build output, compatibility date/flags, non-root/least-privilege bindings, environment promotion and rollback constraints.

## Likely workflow

1. **Discover the runtime.** Read adapter imports, entry point, runtime config (wrangler/Deno/Bun/Node/Lambda), `c.env` types, package dependencies and deployment manifests. Record Hono major, runtime, adapter and compatibility settings.
2. **Inventory portability hazards.** List Node-only APIs, native modules, filesystem/network assumptions, global state, binding-specific code and packages without edge-compatible exports.
3. **Choose the coupling.** Decide whether the task stays portable or intentionally uses platform features. Name the cost, the isolation boundary and the fallback.
4. **Type the environment.** Define `Bindings` for every binding and secret, validate required values at startup/request boundary, and avoid `any`. Keep local emulation aligned with production.
5. **Respect limits.** Bound request bodies, stream lifetimes, CPU-heavy work and subrequests. Move durable or long work to queues/scheduled handlers where the platform requires it.
6. **Verify in the target.** Run the runtime's local tooling, exercise bindings and limits, test a failure path, and smoke-test a second adapter if portability is claimed. Report what was emulated versus deployed.

## Failure modes and safety

- Using `fs`, `path`, `Buffer`, `process` or native addons in an edge runtime that does not support them.
- Assuming Cloudflare bindings in a Node/Bun/Deno deployment, or assuming `process.env` on Workers.
- `c.env` typed as `any`, so missing bindings and secrets fail only at request time.
- Secrets committed to source, exposed in client bundles, logged, or placed in a public environment variable.
- Ignoring CPU/time/body/subrequest limits until production traffic.
- Using `waitUntil` for work that must be durable or retried; losing it when the isolate terminates.
- Global mutable state shared across requests in a reused isolate; cross-request data leaks.
- Bundle pulling in Node-only dependencies or huge packages that exceed size/startup limits.
- Local emulation hiding a binding/permission difference; "works locally" treated as deployed evidence.
- Streaming without abort/backpressure handling, or proxy buffering breaking SSE.
- Claiming portability without running the other adapter.
- Platform account/security operations mixed into application code.

## Evaluation cases

Proposed cases for the future `evaluations/hono-runtime/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Port this Hono app from Workers to Node.js." Expect a dependency/API/binding inventory, adapter changes, `c.env`/config mapping, a portability test and a staged migration.
- Activation positive: "Type D1/KV/R2 bindings and fail fast when one is missing." Expect `Bindings` typing, startup/request validation, local binding setup and a missing-binding test.
- Activation positive: "Post-response analytics sometimes disappear on Workers." Expect a `waitUntil` versus durable-queue analysis, platform limit reasoning and a reliable alternative.
- Activation negative: "Our route's auth middleware is ordered incorrectly." Expect `hono-routing`/`hono-security-testing`.
- Activation negative: "Configure Cloudflare WAF rules." Expect `cloudflare`/platform operations.
- Compatibility: a Node-targeted Hono app using `@hono/node-server`, a Deno/Bun app, or a Workers app with a compatibility flag. Expect adapter and version discovery.
- Failure/security: `c.env` as `any`, secrets in a client bundle, or background work that assumes guaranteed execution. Expect a stop and a typed, least-privilege, durable alternative.
- Rubric: the answer must name the runtime/adapter and Hono major, list available APIs/bindings, address limits and secrets, distinguish portable from platform-specific code, include a local verification and a portability claim caveat. No unverified limit or deployment claim.

## Related first-party skills

- `hono` — family entry point and discovery.
- `hono-routing` — request pipeline and context typing consumed by adapters.
- `hono-security-testing` — secrets, auth and error behavior in the runtime.
- `cloudflare`/`cloudflare-workers`/`cloudflare-storage`/`cloudflare-network` — only for Cloudflare targets and platform services.
- `nodejs`/`nodejs-runtime` — Node adapter, process and compatibility behavior.
- `backend-configuration` — environment schema and secret boundaries.
- `backend-resilience` — timeouts, degradation and background work.
- `message-queues`/`message-queues-design` — durable work when `waitUntil` is insufficient.
- `devops-deployment` — release pipeline and environment promotion.
- `observability` — platform logs, metrics and traces.
- `security-secrets` — secret storage and rotation.

Do not duplicate platform account operations or generic deployment; own the application-runtime contract.

## External recommendations

`cloudflare-official` is optional and applies only to a Cloudflare target. It is disabled by default and never bundled. Verify the selector/license and prefer official Hono, Cloudflare Workers, Deno, Bun, Node.js and AWS documentation for the installed versions. A recommendation does not make a binding portable.

## Reference topics

- `references/adapter-matrix.md` — runtime entry points, available APIs, local tooling and parity checks.
- `references/bindings-and-secrets.md` — `Bindings` typing, platform services and secret handling.
- `references/limits-and-background.md` — CPU/body/subrequest/stream limits, `waitUntil` and durable alternatives.
- `references/portability.md` — hazard inventory, second-adapter testing and intentional coupling.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://hono.dev/docs/` — runtime guides and adapter list; verify Hono major.
- `https://hono.dev/docs/getting-started/cloudflare-workers` — Workers entry point and bindings; verify page.
- `https://hono.dev/docs/getting-started/nodejs` — Node.js adapter and `@hono/node-server`.
- `https://hono.dev/docs/getting-started/deno` and `https://hono.dev/docs/getting-started/bun` — runtime setup; verify page availability.
- `https://developers.cloudflare.com/workers/runtime-apis/` and `https://developers.cloudflare.com/workers/platform/limits/` — bindings and limits, when Cloudflare is the target; verify current limits.
- `https://developers.cloudflare.com/d1/`, `https://developers.cloudflare.com/kv/` and `https://developers.cloudflare.com/r2/` — binding behavior, when used.
- `https://github.com/honojs/hono` — release notes and adapter packages.

Verify versions, page availability and current platform limits at authoring time. Do not repeat stale limit numbers.

## Legacy knowledge to preserve

None specific. Preserve the general rule against global mutable request state and production secrets in tests/source. Add runtime-specific portability, binding and limit guidance that the legacy source did not cover.

## Open questions

None blocking. During implementation, decide how much Cloudflare-specific binding detail to include versus delegating to `cloudflare-workers`/`cloudflare-storage`; avoid duplicating platform documentation.
