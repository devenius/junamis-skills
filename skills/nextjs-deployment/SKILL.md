---
name: nextjs-deployment
description: "Deploy a Next.js application to Node, Docker, static export, adapters or edge-capable targets and prove the target preserves the features the app requires. Covers output modes, shared caches, encryption keys, deployment IDs, version skew, environment and secrets, streaming and runtime smoke verification; a green build is not runtime correctness."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js deployment

Deployment is a compatibility and verification problem, not a platform preference. A successful `next build` proves that the application compiled; it does not prove that the target streams responses, shares its cache, preserves Server Action closures across replicas, optimises images or serves the right assets after a rolling deploy. Start with the features the app actually uses, then choose or reject a target against them.

## Purpose and activation

Activate when the task is to:

- move a Next.js application to Node, Docker, Kubernetes, a static host, an adapter-based platform or an edge-capable target;
- choose between `next start`, `output: "standalone"`, `output: "export"` and an adapter;
- keep ISR, Cache Components, Server Actions, Proxy or image optimisation working on a multi-instance deployment;
- fix stale assets, chunk-load errors or "Failed to find Server Action" after a rolling deploy;
- separate build-time configuration from runtime configuration and inject secrets safely;
- prove a deployed target works with runtime checks rather than build logs.

Outcome: a documented feature-to-target matrix, a build and output mode, separated build/runtime configuration, cache and multi-instance decisions, a streaming-capable edge configuration, and recorded smoke evidence with a rollback path.

## When not to use

- **Designing a CI/CD pipeline.** Use `devops-ci-cd` (planned) or `github-actions-workflows` (planned); this skill supplies the Next.js build and smoke commands.
- **Hardening a container image or reducing CVEs.** Use `docker-security` and `docker-images` (planned); this skill covers Next.js packaging requirements.
- **Operating Kubernetes, a reverse proxy or an observability stack.** Use `kubernetes-workloads` and `kubernetes-operations` (planned), `reverse-proxy-routing` (planned), or the ready `observability-logging`/`observability-metrics`.
- **Executing a rollback during an incident.** Use `reliability-rollback`; this skill defines the Next.js-specific constraints and verification.
- **Vercel project settings, domains and billing.** Use `vercel`, `vercel-deployment` or `vercel-operations` (planned).
- **Cache semantics or rendering strategy.** Use `nextjs-caching` and `nextjs-rendering`; this skill owns the infrastructure that must support them.
- **The target cannot support a required feature.** Stop and report the gap. Do not silently remove Server Actions, ISR or image optimisation to make a static host fit.

## Project discovery

Build a feature inventory before comparing targets.

| Area | What to establish |
|---|---|
| Versions | `next`, `react`, Node, TypeScript and package manager. Next.js 16 requires Node.js 20.9+ and TypeScript 5.1+. |
| Rendering | App Router or Pages Router; static, dynamic, ISR, PPR/Cache Components and streaming usage. |
| Server features | Server Actions, Route Handlers, Proxy/middleware, Draft Mode, `after()`, image optimisation and custom loaders. |
| Build | `next build` command, Turbopack or webpack, `output` mode, monorepo tracing root and environment files loaded at build time. |
| Target | Platform, runtime, replica count, filesystem persistence, shared cache availability, CDN and reverse proxy. |
| Identity | Build ID, `generateBuildId`, deployment ID and how the running artifact exposes its version/commit. |
| Configuration | Which values are build-time, which are runtime, which are `NEXT_PUBLIC_`, and which are secrets. |
| State | Cache handler requirements, tag coordination, encryption key distribution and schema compatibility across versions. |
| Operations | Readiness/liveness, drain period, `SIGTERM` handling, rollback artifact and who decides. |
| Verification | Staging URL, smoke paths, expected headers, a test Server Action and a revalidation path. |

If a required feature has no owner on the target, the matrix is already failing. Record that before writing configuration.

## Workflow

1. **Inventory required features.** List what the app needs at runtime: SSR, ISR, Cache Components, Server Actions, Proxy, image optimisation, streaming, Draft Mode and `after()`.
2. **Compare targets.** Use the feature matrix. Reject a target that cannot support a required feature before configuring it. Distinguish functional fidelity (features work) from performance fidelity (they work at CDN latency).
3. **Choose the build and output mode.** `next start` for a Node server, `output: "standalone"` for a traced minimal image, `output: "export"` only for an app whose server features are genuinely unused, or an adapter when the platform provides one.
4. **Separate build from runtime.** Move environment-dependent values to runtime where possible. Document every `NEXT_PUBLIC_` value as frozen at build time and every server value read during prerendering.
5. **Design shared state.** Decide whether the cache must be shared across replicas. If so, specify `cacheHandler`/`cacheHandlers`, tag coordination, serialization, bounds and failure behaviour.
6. **Make instances consistent.** Set a shared Server Function encryption key and a deployment ID. Plan rolling deploys and version-skew handling.
7. **Prepare the edge.** Configure the reverse proxy and load balancer for streaming, body limits, timeouts and forwarded headers. Confirm the Proxy runtime constraint.
8. **Verify on the target.** Deploy to staging, run the feature smoke tests, inspect headers and cache behaviour, test a Server Action and a revalidation, then record evidence and rollback steps.

### Target selection

| Target | Feature support | Main constraints |
|---|---|---|
| Node.js with `next start` | All Next.js features | You own the reverse proxy, cache persistence, image runtime and process lifecycle |
| Docker with standalone output | All, with a traced minimal runtime | Copy `public` and `.next/static`; run as non-root; persist or share the cache; provide `sharp` |
| Static export (`output: "export"`) | HTML/CSS/JS, prerendered Server Components, static GET Route Handlers | No Server Actions, ISR, Proxy, cookies, dynamic routes without params, default image loader, Draft Mode or intercepting routes |
| Adapter platform | Varies; a verified adapter runs the compatibility suite | Verify required features yourself; "not listed" is not proof of support |
| Edge-capable target | Limited; depends on the adapter/runtime | Full Next.js needs a Node server; Next.js 16 `proxy` is Node-only, so edge middleware requires `middleware` |

### Build and output modes

- **`next build` + `next start`.** The baseline. The build creates `.next`; the server serves it. Use a process manager or orchestrator, a reverse proxy and a persistent cache location for ISR.
- **`output: "standalone"`.** Creates `.next/standalone` with traced server files and a minimal `server.js`. It does not copy `public/` or `.next/static/`; copy them to `.next/standalone/public` and `.next/standalone/.next/static` or serve them from a CDN. Set `PORT`/`HOSTNAME` when needed.
- **`output: "export"`.** Creates `out/` with static HTML/CSS/JS. It is a different product surface, not a deployment flag. Use a custom image loader and confirm every route can be generated at build time.
- **Adapter.** `adapterPath` is a stable top-level option from 16.2; platforms can also set `NEXT_ADAPTER_PATH`. An adapter transforms the standard build for a platform, but it cannot invent a feature the runtime lacks.
- **Turbopack.** Next.js 16 uses Turbopack by default for build and dev. A custom webpack config fails the default build; use `--webpack` to opt out or migrate the config. This changes the build pipeline, not the runtime feature set.

### Environment and build-time configuration

- Server environment variables are private by default. `NEXT_PUBLIC_` values are inlined into the client bundle during `next build`; changing them requires a rebuild, and they must never contain secrets.
- On **Next.js 16**, `serverRuntimeConfig` and `publicRuntimeConfig` are removed. Read `process.env` on the server and use `NEXT_PUBLIC_` for client values.
- To force a runtime read on 16, call `connection()` before reading `process.env`. Without it, the route may be prerendered and the value captured at build time.
- Standalone output copies `.env` and `.env.production` into `.next/standalone` as runtime defaults. Secrets in those files ship with the artifact; keep only non-secret defaults and inject secrets at runtime, or delete the copies after build.
- One image can be promoted across environments only when environment-specific values are read at runtime. A build with baked `NEXT_PUBLIC_` values is environment-specific by definition.

### Cache and multi-instance consistency

- The default server cache is in memory (about 50 MB) plus disk. On ephemeral compute it is per-instance and short-lived; on Kubernetes each pod has its own copy.
- `cacheHandler` (singular) covers the server cache paths such as ISR, Route Handlers and patched `fetch`/`unstable_cache`; image optimisation uses it only when `images.customCacheHandler: true` (16.2+), otherwise the image cache is separate. `cacheHandlers` (plural) configures `'use cache'` backends and is a stable top-level option in Next.js 16.
- A shared handler must store entries where every instance can reach them, bound the store with TTL or LRU, serialize streams and `Map`/`Buffer` values, index tags and handle storage errors.
- `revalidatePath` is a convenience over cache tags. Tag invalidation must reach every instance; implement `refreshTags()` and `getExpiration()`/`updateTags()` in a distributed handler.
- Cache failure must degrade to a render or a miss, not to an unhandled exception. An unhandled `get()` error propagates as a render error.

### Server Actions and version skew

- Server Function closures are encrypted with a build key. In a multi-instance deployment, set `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` for the build; it must be a base64-encoded AES key of 16, 24 or 32 bytes and identical across instances. Mismatched keys produce "Failed to find Server Action".
- `deploymentId` appends `?dpl=<id>` to static assets, adds `x-deployment-id` to navigation requests and `x-nextjs-deployment-id` to responses, and triggers a hard navigation on mismatch. It is detected from the deployment ID, not a build ID, when set.
- Next.js does not route on `?dpl=`. The host or CDN must route requests to a consistent deployment; otherwise clients bounce between versions and reload.
- `generateBuildId` gives rebuilds a consistent identity. When `deploymentId` is set, Next.js uses a constant build ID unless `generateBuildId` is explicit.

### Proxy, runtime and streaming

- On **Next.js 16**, `middleware` is deprecated and renamed `proxy`; the exported function is `proxy`. `proxy` runs on the Node.js runtime only and cannot be configured to edge. Keep `middleware` if edge runtime is required.
- Reverse proxies buffer by default. For nginx, set `X-Accel-Buffering: no`; also verify load balancers, compression, CDNs and serverless response modes.
- PPR requires end-to-end streaming. Without it, the static shell and dynamic content arrive together after the full render, removing the TTFB advantage.

### Static export gaps

`output: "export"` does not support Server Actions, ISR, Proxy/middleware, cookies, rewrites, redirects, headers, Draft Mode, dynamic routes with `dynamicParams: true` or without `generateStaticParams()`, intercepting routes, or the default image loader. Route Handlers must be `GET` and `force-static`; Cache Components and Partial Prefetching are not supported with export. A marketing site can be exported; an app that mutates data usually cannot without a separate backend.

### Image optimisation when self-hosting

`next/image` works with `next start` when `sharp` is available. On glibc Linux, the optimiser may need the Sharp memory allocator configuration to avoid excessive memory use. Optimised images are cached at runtime and governed by `minimumCacheTTL` (4 hours by default in Next.js 16). A read-only filesystem must still provide a writable cache directory or a custom loader. Static export needs a custom loader because there is no Next.js server at request time.

### Lifecycle and observability

- Separate readiness from liveness. Readiness should fail when a required dependency or cache is unavailable; a 200 from the process alone is not proof the product works.
- Send `SIGINT` or `SIGTERM` and allow a drain period, commonly 10–30 seconds. `next start` finishes in-flight requests and pending `after()` callbacks before exiting; callbacks still running when the drain ends are lost.
- Use `after()` only for work that can tolerate loss. Durable background work belongs in a queue or job system.
- Warm critical routes after a cold start when the first request is expensive, but do not hide a genuinely slow render behind warm-up.

## Correctness, security, performance and accessibility

**Correctness.** Verify direct load, client navigation, reload, a Server Action round trip and a revalidation on the target. A build only proves compilation. Test that cached responses are the intended variant and that a redeploy does not serve an old page with new assets.

**Security.** Never pass secrets as Docker build args or bake them into `NEXT_PUBLIC_` values: image layers and client bundles are readable. Keep `.env*` files out of the build context. Inject secrets at runtime from a secret manager, restrict access, and rotate the Server Function key with a planned deploy. Use TLS end to end and preserve forwarded-header trust boundaries; do not trust client-supplied forwarding headers.

**Performance.** Deployment decides whether the CDN can cache the static shell, whether compression is negotiated, whether streaming reaches the client and whether images are optimised close to users. Measure these on the target, not only locally. Capacity and cache hit rate belong to `performance`/`performance-capacity` (planned).

**Accessibility.** Error pages, maintenance responses and loading states must remain accessible. Do not replace a framework error boundary with a blank 500 page. A static export still needs a useful 404 and correct language metadata.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Build-only confidence | Add runtime smoke tests for each required feature; do not call the deploy healthy from a green build |
| `NEXT_PUBLIC_` value baked into an image | Rebuild per environment or move the value to a runtime server read; never put a secret in a public variable |
| Build-time server value missing at runtime | Identify the prerendered route, move the read to request time with `connection()` or provide the value during build |
| Unshared cache | Configure a shared handler with tag coordination; disable the default in-memory assumption |
| Server Action key mismatch | Build all instances with the same `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`; redeploy consistently |
| Version skew after rollout | Set `deploymentId`, route by deployment at the CDN, use immutable assets, and verify hard-navigation behaviour |
| Buffered streaming | Configure the proxy/load balancer/CDN for chunked or HTTP/2 streaming; test with a timed chunk reader |
| Image optimisation fails | Install `sharp`, provide a writable cache, check `minimumCacheTTL` and remote patterns, or use a custom loader |
| Static export surprise | Run the feature matrix; split the static marketing site from the dynamic app, or change target |
| Abrupt shutdown | Handle `SIGTERM`, add a drain period, move durable work to a queue |
| Secret leakage via build arg | Rebuild without the arg, rotate the secret, purge the image layer and audit access logs |
| Blocked or unverified work | State the missing target capability, staging access or evidence and what remains unknown |

## Verification and completion criteria

Run on the target, not only locally:

- Build artifact: inspect `.next/standalone/server.js`, copied `public/` and `.next/static`, the build ID and the deployment ID.
- Runtime: `GET /` and a representative dynamic route; record status, latency, cache headers and deployment headers.
- Streaming: timed chunk reader through the real proxy/CDN; record TTFB and first meaningful chunk.
- Server Action: submit a form or call the action, then confirm the expected result and no "Failed to find Server Action".
- Revalidation: trigger the documented ISR/tag path and confirm every instance serves the new content.
- Images: request an optimised image, check the format/size and a direct `/_next/image` request; confirm a read-only filesystem does not break the cache.
- Skew: request an old asset/action after a rollout and confirm the documented hard-navigation or routing behaviour.
- Lifecycle: send `SIGTERM`, confirm in-flight requests finish and `after()` work completes within the drain period.
- Rollback: confirm the previous artifact, schema compatibility and decision owner before calling the deployment complete.

Complete when:

- every required feature maps to a tested target capability;
- build-time and runtime configuration are documented, including every inlined `NEXT_PUBLIC_` value;
- cache, encryption key and deployment identity are consistent across instances;
- streaming and image paths are verified through the production edge;
- smoke evidence includes commands, timestamps and results;
- rollback constraints and unverified features are stated;
- no check is claimed as run without evidence.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-caching` — cache semantics and revalidation; this skill owns the shared infrastructure.
- `nextjs-rendering` — output mode and PPR/Cache Components; this skill verifies the target supports them.
- `nextjs-authentication` — session cookies and secrets across TLS, proxies and multiple instances.
- `nextjs-middleware` — proxy/middleware runtime and target availability.
- `nextjs-performance` — CDN, compression, streaming and asset delivery interaction.
- `devops-deployment` — immutable releases, rollout strategy, smoke tests and rollback readiness.
- `devops-environments` (planned) — environment parity and secret separation.
- `devops-release` — versioning and release records.
- `docker`, `docker-images`, `docker-security`, `docker-operations` (planned) — container build, hardening and operation.
- `kubernetes-workloads` and `kubernetes-operations` (planned) — orchestration and pod lifecycle.
- `reverse-proxy` and `reverse-proxy-routing` (planned) — streaming, timeouts and forwarded headers.
- `observability-logging` and `observability-metrics` — runtime evidence.
- `reliability-rollback` — rollback execution; this skill defines the Next.js constraints.
- `vercel`, `vercel-deployment`, `vercel-operations` (planned) — when Vercel is the chosen target.

## External recommendations

`vercel-optimize` — optional and conditional. Load it only when Vercel is the selected platform and the team wants platform-specific cost or performance optimisation. It is not a deployment requirement, is never bundled, and its availability and licence must be checked before use. First-party fallback: this skill plus `vercel-deployment` (planned).

## Sources

- Next.js, *Self-hosting* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- Next.js, *Deploying* (page last updated 2026-08-06; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/deploying
- Next.js, *Static Exports* (page last updated 2026-12-02; checked 2026-12-07): https://nextjs.org/docs/app/guides/static-exports
- Next.js, *How to upgrade to version 16* (page last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *output* (page last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/output
- Next.js, *cacheHandlers* (page last updated 2026-10-14; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers
- Next.js, *deploymentId* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId
- Next.js, *Deploying to Platforms* (page last updated 2026-03-30; checked 2026-12-07): https://nextjs.org/docs/app/guides/deploying-to-platforms
- Next.js, *Environment Variables* (page last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/guides/environment-variables
- Next.js, *adapterPath* (page last updated 2026-09-29; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/adapterPath
- Next.js, *Streaming* (page last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/guides/streaming
- Next.js, *Docker standalone example* (checked 2026-12-07): https://github.com/vercel/next.js/tree/canary/examples/with-docker
- Docker, *Multi-stage builds* (checked 2026-12-07): https://docs.docker.com/build/building/multi-stage/

Version-dependent note: output modes, cache APIs, the Proxy runtime, runtime configuration and adapter support change by major. Re-check the installed version and target documentation before applying a claim.

## Reference map

- `references/target-feature-matrix.md` — target comparison, feature requirements and adapter verification. Load when choosing or rejecting a target.
- `references/self-hosting-checklist.md` — standalone packaging, Docker, shared cache, encryption key, deployment ID, images and streaming. Load when operating a Node/Docker deployment.
- `references/environment-and-secrets.md` — build-time versus runtime values, `.env` handling, secret injection and rotation. Load when configuration or secret exposure is the question.
- `references/verification.md` — runtime smoke tests, header/cache checks, skew tests and rollback constraints. Load before declaring a deployment healthy.
- `references/sources.md` — verified deployment facts, version register and citations. Load when a claim depends on a Next.js version or platform.
