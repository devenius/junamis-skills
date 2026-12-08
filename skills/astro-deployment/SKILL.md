---
name: astro-deployment
description: "Use when an Astro site must run somewhere real: choosing static versus on-demand output, adding a Node, serverless or edge adapter, separating build-time from runtime environment variables, configuring caching or ISR, fixing image optimization on the target, generating SEO artifacts, or planning a rollback. Verifies the deployed target instead of trusting a green build."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: astro
  category: full-stack
  kind: capability
---

# Astro deployment

A successful `astro build` proves the project compiled. It does not prove that the target can render an on-demand route, stream HTML, optimize an image, read a runtime secret, or serve a consistent deployment after a rolling release. Astro's default output is static, so most deployment problems begin when a project quietly needs a server feature that the chosen target does not provide. Inventory the features first, then choose the target.

## Purpose and activation

Use this skill to:

- choose between fully static output and on-demand rendering;
- install and configure `@astrojs/node`, `@astrojs/vercel`, `@astrojs/netlify` or `@astrojs/cloudflare`;
- decide standalone versus middleware mode, serverless versus edge;
- keep `PUBLIC_`, `astro:env` and runtime secrets correct across environments;
- make caching, ISR, headers or CDN behavior match the rendering model;
- keep image optimization and SEO working after deployment;
- plan a rollback and verify a deployment rather than a build.

Activate when the prompt mentions adapters, deployment targets, `output`, `prerender`, environment variables at deploy time, caching headers, image services, sitemaps or a production rollout. Do not activate for island directives (`astro-frontend`), collection schemas (`astro-content`), or the detailed routing/endpoint design (`astro-rendering`).

## When not to use

- The question is which routes should be static or server-rendered in code: use `astro-rendering`; this skill covers how the target supports that choice.
- The issue is a content schema, loader or Markdown rendering: use `astro-content`.
- The issue is hydration, component choice or client directives: use `astro-frontend`.
- The task is CI/CD pipeline authoring, container hardening, Kubernetes or DNS: use `devops-ci-cd`, `github-actions-workflows`, `docker-security`, `kubernetes-workloads` or `networking`.
- The task is executing an incident rollback: use `reliability-rollback`; this skill defines the Astro-specific constraints.
- Vercel account, billing or domain settings: use the platform's own operations guidance.
- The target cannot support a required feature: stop and report the gap instead of removing the feature to fit the host.

## Project discovery

Build a feature inventory before comparing targets.

| Area | Evidence to collect |
|---|---|
| Versions | `astro`, Node, the adapter package and its peer range, plus integrations. Astro 7.4.14 requires Node 22.23.4 or newer. |
| Output | `output` in `astro.config.*` (`static` default or `server`), and every route that sets `export const prerender`. |
| Server features | On-demand pages, API endpoints, server islands, actions, sessions, middleware, cookies and streaming. |
| Adapter | Which adapter is installed, its version, and its options (Node mode, Vercel ISR/image settings, Cloudflare bindings). |
| Integrations | MDX, sitemap, framework renderers, image services, and anything that changes build output. |
| Images | The image service in use, whether remote domains are authorized, and whether the target can run Sharp or needs passthrough or a platform service. |
| Configuration | `site`, `base`, `trailingSlash`, `build.client`, `build.server`, `compress`, `security.csp`, `env.schema` and `session`. |
| Environment | Which values are `PUBLIC_`, which are server secrets, which are read at build time, and which are read at runtime. |
| Host | Runtime, region, replica count, memory and time limits, filesystem writability, CDN and shared cache. |
| Identity | How the running artifact exposes its commit or deployment id, and whether skew protection exists. |
| Operations | Health checks, drain period, log access, rollback artifact and the person who decides. |
| Acceptance | The smoke paths, expected status and headers, a rendered image, a form or action round trip, and a revalidation path. |

If a required feature has no owner on the target, the matrix already fails. Record it before writing configuration.

## Workflow

1. **Inventory required features.** List SSR, endpoints, server islands, actions, sessions, streaming, image optimization, MDX and any runtime secret.
2. **Compare targets.** Use the adapter table. Reject a target that cannot support a required feature before configuring it.
3. **Set the output model.** Keep the default `static` unless most routes need a server. Add an adapter, then use `prerender = false` per route, or `output: 'server'` with `prerender = true` for exceptions.
4. **Choose the adapter mode.** For Node, decide standalone (it serves assets) versus middleware (you own the HTTP server and static files). For platforms, decide serverless versus edge and whether ISR or skew protection is needed.
5. **Separate build from runtime.** Document every `PUBLIC_` value as frozen at build time, every server value read during prerendering, and every secret injected at runtime. Prefer `astro:env` with an explicit schema.
6. **Verify images.** Choose the platform image service, Sharp, or passthrough. Authorize remote domains. Confirm the target has a writable cache or a CDN-backed service.
7. **Complete SEO.** Set `site`, add a sitemap integration, emit canonical URLs, robots and a real 404 with the correct status.
8. **Design caching and rollback.** Set `Cache-Control` per route, use immutable hashed assets, enable ISR or skew protection where available, and keep the previous deployment ready.
9. **Build and verify on the target.** Deploy to staging, run the smoke paths, inspect headers and images, exercise one on-demand route and one action, then record evidence and rollback steps.

### Adapter selection

| Target | Package (checked 2026-12-08) | Use when | Main constraints |
|---|---|---|---|
| Static host | none | Every route is prerendered and no server feature is needed | No on-demand routes, cookies, actions, sessions or server islands; image service must be build-time or passthrough |
| Node standalone | `@astrojs/node` 11.1.15 | You control a Node process, container or VM | You own the reverse proxy, TLS, scaling, cache and process lifecycle |
| Node middleware | `@astrojs/node` 11.1.15 | Astro must sit inside Express or Fastify | You serve `dist/client/` and handle unmatched routes |
| Vercel | `@astrojs/vercel` 12.0.0 | You deploy to Vercel and want its image service or ISR | Platform-specific behavior; edge middleware is opt-in |
| Netlify | `@astrojs/netlify` 8.2.14 | You deploy to Netlify | Verify the adapter's current function and image behavior |
| Cloudflare | `@astrojs/cloudflare` 14.4.10 | You deploy Workers or Pages | Cloudflare runtime APIs and bindings replace `process.env` in places |

Always read the installed adapter's documentation; options and peer ranges change between majors.

### Build output and environment

- A static build writes to `dist/`. A server build writes a client directory (`dist/client/` by default) and a server directory (`dist/server/`); the Node standalone entry is `dist/server/entry.mjs`.
- The Node adapter serves `dist/client/` in standalone mode and sets `Cache-Control: public, max-age=31536000, immutable` for hashed `dist/client/_astro/` assets. Assets outside that folder need their own headers.
- `PUBLIC_` variables are available on the client. Everything else is server-only. Astro exposes `import.meta.env` and supports `.env` files by mode; `astro build` defaults to `production`, and `--mode` selects another file.
- `.env` files are not loaded inside `astro.config.mjs`; use `process.env` or Vite's `loadEnv()` there.
- `astro:env` adds a validated schema with `context` (client/server) and `access` (public/secret). Secret server variables are validated on import, so builds may need dummy values.
- At runtime, most adapters expose `process.env`, but not all: Deno uses `Deno.env.get()` and Cloudflare exposes bindings through its runtime. Confirm the mechanism for the target.
- Never put a secret in a `PUBLIC_` variable. It is inlined into the client bundle.

### Rendering, caching and rollback

- Static pages can be cached aggressively; on-demand pages need an explicit `Cache-Control` policy set through `Astro.response.headers` or the adapter.
- Do not cache personalized HTML publicly. Key any cache by identity, or mark it private.
- HTML that references hashed assets should be revalidated (`no-cache`) so a new deployment is picked up. Hashed assets can be immutable forever.
- Vercel ISR caches on-demand pages after the first request. It supports time-based `expiration`, on-demand invalidation with a `bypassToken`, path `exclude` lists and draft mode. By default ISR ignores `Cache-Control` unless an `expiration` is configured.
- Skew protection keeps a browser on the deployment that served its HTML. Without it, a user can request an old page and a new chunk that no longer exists.
- A rollback needs the previous artifact, compatible database or CMS state, a cache invalidation decision, and a verified route back. Hashed assets make the code rollback easy; data migrations are the hard part.
- Sessions need a driver on ephemeral targets. The Node adapter falls back to the filesystem, which is wrong for multi-instance or ephemeral hosts.

### Images and SEO

- `<Image />` and `<Picture />` are optimized at build time for prerendered pages and on the fly for on-demand pages. On-demand optimization needs a service that works on the target.
- Sharp is the default service. Some adapters provide their own service (Vercel's image service is opt-in); others need `passthroughImageService()` when Sharp cannot run.
- Remote images are only optimized when their domain or pattern is authorized in `image.domains` or `image.remotePatterns`.
- Processed assets are cached in `node_modules/.astro` by default. Preserve that directory between builds when build time matters.
- SEO depends on `site`: canonical URLs, sitemap generation and absolute social images need it. Add `@astrojs/sitemap` (3.7.7) and a robots policy. A 404 page must return 404, not 200.

## Correctness, security and operations

- **Version before claim.** Adapter options, output modes, image services and runtime APIs change by major. State the installed versions and read their docs.
- **Least privilege for the runtime.** Give the deployed function only the secrets and bindings it needs. Rotate after an exposure.
- **Trust boundaries survive deployment.** Forwarded headers come from the proxy, not the client. Do not trust `X-Forwarded-*` unless the edge strips client values.
- **Cache keys carry identity.** A shared CDN entry must never mix users or tenants.
- **Errors are routes.** A 500 page, a 404 and a redirect must preserve status codes and accessibility.
- **Measure at the target.** Check TTFB, streaming, compression and image format on the deployed host, not locally.
- **Report honestly.** Distinguish build success from runtime smoke success, and mark untested features.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Build-only confidence | Add a runtime smoke test per required feature; do not call the deploy healthy from a green build |
| Missing adapter for an on-demand route | Install and configure the adapter, or make the route prerendered with `getStaticPaths()` |
| `PUBLIC_` secret inlined | Remove it from the client bundle, rotate the secret, and move it to a server variable |
| Build-time server value missing at runtime | Move the read to request time or provide the value during build; document which |
| Images unoptimized in production | Choose a supported image service, authorize remote domains, or use passthrough deliberately |
| Cache serves stale or mixed HTML | Correct the `Cache-Control` policy and key, and invalidate the CDN |
| Version skew after rollout | Use immutable assets, skew protection or deployment-scoped routing, and verify |
| Rollback loses data | Check schema and migration compatibility before rolling back; prefer forward-fix when data changed |
| Sessions lost on restart | Configure a shared session driver instead of the filesystem |
| Blocked or unverified | Report the missing target capability, credential or staging access and what remains unknown |

## Verification and completion criteria

Run on the target, not only locally:

- Build artifact: inspect `dist/` or `dist/client/` plus `dist/server/`, and record the adapter version and output mode.
- Static route: request a prerendered page; record status, headers and cache policy.
- On-demand route: request a `prerender = false` page or endpoint; confirm it renders and streams.
- Action or form: submit once and confirm the result and any session cookie.
- Image: request an optimized image and confirm the format and dimensions; check the on-demand endpoint when applicable.
- SEO: confirm canonical URL, sitemap entry, robots and a 404 with status 404.
- Cache: request twice and compare headers; revalidate or invalidate and confirm the new content.
- Rollback: redeploy the previous artifact and confirm the documented behavior and data compatibility.
- Lifecycle: stop the process and confirm in-flight requests finish within the drain period.

Complete when every required feature maps to a tested target capability, build-time and runtime configuration are documented, images and SEO are verified, caching and rollback are explicit, and unverified features are listed with a next check. Never claim a smoke test ran without evidence.

## Related first-party skills

- `astro` — family entry, version discovery and boundary selection.
- `astro-rendering` — static versus server output, endpoints and `prerender` decisions in code.
- `astro-content` — collections, loaders and Markdown that the deployment must render.
- `astro-frontend` — islands that must hydrate on the target.
- `devops-deployment`, `devops-environments`, `devops-release` — rollout, environments and release records.
- `reliability-rollback`, `reliability-incident-response` — rollback execution and incident handling.
- `docker`, `docker-images`, `docker-security`, `kubernetes-workloads`, `kubernetes-operations` — self-hosted packaging and orchestration.
- `reverse-proxy`, `reverse-proxy-routing` — streaming, timeouts and forwarded headers.
- `security-secrets`, `security-web-security` — secrets, CSP and headers.
- `frontend-seo`, `performance`, `observability-logging`, `testing`, `testing-end-to-end` — SEO method, measurement, evidence and tests.

Load only what the task needs.

## External recommendations

None. No Astro-specific recommendation exists in `catalog/external-skills.yaml`. `vercel-optimize` is scoped to Vercel/Next.js deployment guidance and does not apply to Astro work; if the team uses Vercel, rely on the `@astrojs/vercel` documentation and this skill. Recommendations are optional, disabled by default and never bundled.

## Sources

- Astro documentation, *Deploy your Astro Site* (living page, checked 2026-12-08): https://docs.astro.build/en/guides/deploy/
- Astro documentation, *On-demand rendering* (living page, checked 2026-12-08): https://docs.astro.build/en/guides/on-demand-rendering/
- Astro documentation, *@astrojs/node* (adapter 11.1.15, checked 2026-12-08): https://docs.astro.build/en/guides/integrations-guide/node/
- Astro documentation, *@astrojs/vercel* (adapter 12.0.0, checked 2026-12-08): https://docs.astro.build/en/guides/integrations-guide/vercel/
- Astro documentation, *Using environment variables* (living page, checked 2026-12-08): https://docs.astro.build/en/guides/environment-variables/
- Astro documentation, *Images* (living page, checked 2026-12-08): https://docs.astro.build/en/guides/images/
- npm registry metadata for `astro` 7.4.14, `@astrojs/node` 11.1.15, `@astrojs/vercel` 12.0.0, `@astrojs/netlify` 8.2.14, `@astrojs/cloudflare` 14.4.10 and `@astrojs/sitemap` 3.7.7 (checked 2026-12-08).

The dated register is in [sources](references/sources.md).

## Reference map

- [Adapters](references/adapters.md) — target comparison, Node modes, Vercel/Netlify/Cloudflare behavior and adapter option reference. Load when choosing or configuring a target.
- [Build output and environment](references/build-output-and-env.md) — output directories, `PUBLIC_` versus secrets, `astro:env`, runtime mechanisms and build/runtime separation. Load when configuration or secret exposure is the question.
- [Rendering, caching and rollback](references/rendering-caching-and-rollback.md) — `output`, `prerender`, headers, ISR, skew, sessions and rollback constraints. Load before a rollout.
- [Images and SEO](references/images-and-seo.md) — image services, remote authorization, sitemap, canonical URLs and status codes. Load when assets or crawlability are involved.
- [Sources](references/sources.md) — verified versions, URLs and the claims they support. Load when a statement depends on a version.
