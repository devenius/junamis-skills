---
id: nextjs-deployment
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js deployment: Node, Docker, static export, adapters and runtime verification"
updated: 2026-12-07
---

# `nextjs-deployment` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Turning a built Next.js application into a running service on a specific target, and proving that the target preserves the features the app relies on. It treats deployment as a compatibility and verification problem, not as a platform preference.

It owns:
- Target discovery and feature matrix: Node.js server, Docker/standalone output, static export, verified or platform-specific adapters, and edge-capable runtimes.
- Build versus runtime configuration: `output` mode, `next build`/`next start`, standalone tracing, asset handling and build IDs.
- Environment variables: server-only defaults, `NEXT_PUBLIC_` inlining, runtime reads with `connection()`, per-environment promotion and secret injection.
- Caching infrastructure: local filesystem cache, shared cache handlers, in-memory limits and multi-instance tag coordination.
- Multi-instance correctness: Server Function encryption key, `deploymentId`, version skew and rolling deploys.
- Image optimisation when self-hosting: runtime optimisation, `sharp` requirements, cache TTL and custom loaders.
- Streaming: reverse-proxy buffering, `X-Accel-Buffering`, load balancer support and PPR requirements.
- Health, shutdown and background work: readiness, `SIGTERM` draining and `after()` callbacks.
- Static export limitations: no server features, no image optimisation without a loader, no proxy/middleware, no dynamic routes without known params.
- Observability hooks: logs, request IDs, error reporting and deployment markers.
- A deployment verification checklist that separates build success from runtime correctness.

It does not own generic deployment practice or CI/CD (`devops-deployment`, `devops-ci-cd`), container hardening (`docker-security`, `docker-images`), Vercel account operations (`vercel`, `vercel-deployment`, `vercel-operations`) or rollback procedure (`reliability-rollback`). It covers the Next.js-specific compatibility layer.

## Activation boundary

- Positive: "Deploy to Kubernetes with three replicas and keep ISR and Server Actions working." Expect standalone output, shared cache, encryption key, deployment ID and streaming checks.
- Positive: "We want a static export for S3 but use Server Actions and image optimisation." Expect a feature-gap analysis and either a target change or a redesign.
- Positive: "Previews work but production shows stale assets after a rolling deploy." Expect version-skew analysis, `deploymentId` and asset strategy.
- Negative: "Write the GitHub Actions workflow for tests and deployment." Use `github-actions-workflows` and `devops-ci-cd`.
- Negative: "Harden our Docker base image and reduce CVEs." Use `docker-security` and `docker-images`.
- Negative: "Configure Vercel project settings and domains." Use `vercel-deployment` / `vercel-operations`.

## Topics to author

- Target decision table: feature support for Node, Docker, static export, adapters and edge; which Next.js features each loses.
- Build commands: `next build`, `next start`, `output: "standalone"`, `output: "export"`, and the files each produces.
- Standalone packaging: traced dependencies, `public/` and `.next/static` copying, `PORT`/`HOSTNAME`, non-root user and read-only filesystems.
- Environment variables: build-time inlining of `NEXT_PUBLIC_`, server-only access, `connection()` for runtime reads, and one image promoted across environments.
- Secrets: injection at runtime, avoiding secrets in build args or client bundles, and rotation.
- Cache architecture: default filesystem cache, memory limits, custom `cacheHandler`, `cacheHandlers` for `use cache`, tag indexing and `refreshTags`.
- Multi-instance: `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`, consistent build IDs, `generateBuildId`, `deploymentId`, version skew and hard navigation fallback.
- Image optimisation: runtime service, `sharp`, memory allocator notes on glibc, `minimumCacheTTL`, remote patterns and disabling optimisation.
- Streaming: reverse proxy configuration, chunked transfer, HTTP/2, buffering load balancers and the effect on PPR.
- Health and lifecycle: readiness versus liveness, warm-up, graceful shutdown, drain period and `after()` completion.
- Static export: supported and unsupported features, trailing slashes, image loader, and CDN routing/fallback rules.
- Adapters: what the Adapter API can change, which platforms are documented as verified, and how to test a non-verified integration.
- Verification: build artefact inspection, runtime smoke tests, header checks, cache behaviour, streaming timing, Server Action round trip and rollback.

## Likely workflow

1. **Discover.** Identify the app's required features (SSR, ISR, Server Actions, image optimisation, middleware/proxy, streaming) and the candidate target's capabilities.
2. **Compare.** Build a feature matrix. Reject a target that cannot support a required feature before writing configuration.
3. **Configure the build.** Choose `output` mode, Node version, package manager, standalone tracing and asset copying.
4. **Separate configuration from build.** Move environment-dependent values to runtime where possible; document which are inlined.
5. **Design shared state.** Decide whether the cache must be shared; if so, specify the handler, tag coordination and failure behaviour.
6. **Make instances consistent.** Set the Server Function encryption key and deployment ID; plan rolling deploy and skew handling.
7. **Prepare the edge.** Configure the reverse proxy for streaming, body limits, timeouts and forwarded headers.
8. **Verify on the target.** Deploy to a staging instance, run the feature smoke tests, inspect headers and cache, test a Server Action and a revalidation, then record evidence and rollback steps.

## Failure modes and safety

- **Build-only confidence.** A green build with a runtime that lacks streaming, cache sharing or image optimisation.
- **Inlined environment values.** A `NEXT_PUBLIC_` value baked into an image and promoted to the wrong environment.
- **Environment variable at build time.** A server value read during static generation that is unavailable or wrong at runtime.
- **Unshared cache.** Each replica serving different ISR output or stale content after invalidation.
- **Server Action mismatch.** Different encryption keys across instances causing "Failed to find Server Action" errors.
- **Version skew.** Old clients requesting assets or actions from a new deployment without a deployment ID or immutable asset strategy.
- **Buffered streaming.** The proxy or load balancer collects the whole response, negating PPR and Suspense.
- **Image optimisation failure.** Missing `sharp`, memory limits or a read-only cache directory breaking `next/image`.
- **Static export surprise.** Server Actions, dynamic routes, proxy or image optimisation silently unavailable.
- **Abrupt shutdown.** In-flight requests or `after()` work lost on `SIGTERM`.
- **Secret exposure.** Secrets passed as build args, committed to env files or exposed through `NEXT_PUBLIC_`.
- **Stop conditions.** A required feature the target cannot support, no staging environment, or no rollback path for a schema-coupled release.

## Evaluation cases

- Activation positive: "Move from Vercel to Kubernetes with three replicas, keeping ISR and form actions." Expect standalone output, shared cache handler, encryption key, deployment ID, proxy streaming config and a smoke-test list.
- Activation positive: "We need a static export for a marketing site but the app uses a Server Action for the newsletter." Expect a split: static marketing site plus a separate endpoint or service, or a target change; not a silent feature loss.
- Activation positive: "After a rolling deploy, users get chunk-load errors for a few minutes." Expect version-skew diagnosis, deployment ID and immutable asset strategy.
- Activation negative: "Set up a CI pipeline with test, build and deploy stages." Use `devops-ci-cd` and `github-actions-workflows`; this plan supplies the Next.js build and smoke commands.
- Activation negative: "Our Vercel bill is too high." Use `vercel-optimize` / `vercel-operations`.
- Compatibility: a Next.js 13 app deployed with a custom server and no standalone output. Expect the existing model, with a note that custom servers forgo some optimisations and that version-specific cache APIs may differ.
- Failure/security: "Pass `DATABASE_URL` as a Docker build arg so the build can prerender." Expect refusal, an explanation of image-layer leakage and build-time data availability, and a safer prerender/runtime strategy.
- Rubric: the answer must map required features to target capabilities, choose a build/output mode, separate build-time and runtime config, address cache and multi-instance consistency, configure streaming, and list runtime verification evidence.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-caching` — owns cache semantics; this plan owns the cache infrastructure and sharing.
- `nextjs-authentication` — session cookies and secrets must survive the target's TLS and proxy setup.
- `nextjs-middleware` — proxy/middleware availability differs by target and runtime.
- `nextjs-performance` — CDN, compression and asset delivery interact with deployment.
- `devops-deployment`, `devops-environments`, `devops-release` — canonical deployment and release practice.
- `docker`, `docker-images`, `docker-security`, `docker-operations` — container build and hardening.
- `kubernetes-workloads`, `kubernetes-operations` — orchestration and lifecycle when Kubernetes is the target.
- `reverse-proxy` and `reverse-proxy-routing` — streaming, timeouts and forwarded headers.
- `observability-logging`, `observability-metrics` — runtime evidence.
- `reliability-rollback` — rollback execution; this plan defines the Next.js-specific rollback constraints.
- `vercel`, `vercel-deployment`, `vercel-operations` — when Vercel is the chosen target.

## External recommendations

`vercel-optimize` — optional and conditional. Relevant only when Vercel is the selected platform and the team wants platform-specific cost or performance optimisation. It is not a deployment requirement, is never bundled, and the first-party fallback is `nextjs-deployment` plus `vercel-deployment`. Availability and licence must be checked at authoring time.

## Reference topics

- `references/target-feature-matrix.md` — planned capability comparison across Node, Docker, static export, adapters and edge.
- `references/self-hosting-checklist.md` — planned cache, encryption key, deployment ID, image and streaming configuration.
- `references/environment-and-secrets.md` — planned build-time versus runtime configuration.
- `references/verification.md` — planned runtime smoke tests and rollback constraints.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/guides/self-hosting` — page lastUpdated 2026-12-03. Used for reverse proxy, image optimisation, environment variables, cache handlers, build cache, multi-server encryption key, deployment ID, version skew, streaming and graceful shutdown.
- `https://nextjs.org/docs/app/getting-started/deploying` — page lastUpdated 2026-08-06. Used for Node, Docker, static export and adapter options.
- `https://nextjs.org/docs/app/guides/upgrading/version-16` — page lastUpdated 2026-12-04. Used for removed runtime configuration, the `connection()` pattern and `proxy` runtime constraints.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/guides/deploying-to-platforms` and the Adapter API reference.
- `https://nextjs.org/docs/app/guides/static-exports` for the current unsupported-feature list.
- `https://nextjs.org/docs/app/api-reference/config/next-config-js/output` and `cacheHandlers`.
- Docker's official Next.js guide and the Next.js Docker examples.
- Official Vercel, Kubernetes and reverse-proxy documentation for the chosen target.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- Set `output: "standalone"` for a minimal Docker image.
- Environment variables must be prefixed `NEXT_PUBLIC_` to reach the client.
- Images and fonts are optimised by the framework and need runtime support when self-hosting.

Corrections: "default to Vercel" is not a neutral default; deployment is a discovered constraint. A successful `next build` does not prove runtime correctness. `NEXT_PUBLIC_` values are inlined at build time and must not carry secrets. Static export is a different product surface with missing server features, not a deployment flag. Newer versions removed the runtime-configuration API in favour of environment variables and `connection()`.

## Open questions

- Should the plan provide a canonical smoke-test script, or a checklist the project implements?
- How much Kubernetes-specific guidance belongs here before it duplicates `kubernetes-*`?
- Which adapter claims can be stated safely without testing each platform?
