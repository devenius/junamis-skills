---
name: sveltekit-deployment
description: "Use for building and shipping a SvelteKit app: choosing and configuring adapters (node, static, Vercel, Cloudflare, Netlify), understanding build output, environment variables via $app/env or legacy $env, prerender versus server rendering, caching headers, health checks, container and platform deployment, and rollback. Activate when a project moves from dev to a real target, when a build succeeds but the deployment misbehaves, or when secrets, caching or release safety are in question. Discovers the SvelteKit major, adapter and runtime first, then plans an immutable, verifiable release."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sveltekit
  category: full-stack
  kind: capability
---

# SvelteKit deployment

## Purpose and activation

Turn a working SvelteKit app into a reproducible deployment: the right adapter for the target, environment values that are read safely at build and runtime, an explicit prerender/server split, correct caching, a health signal, and a rollback path that does not depend on rebuilding the old code.

Activate when:

- selecting or changing an adapter, or a build works locally but fails on the platform;
- deciding what may be prerendered and what must stay dynamic;
- configuring `$app/env` (SvelteKit 3) or legacy `$env/*`, secrets or per-environment values;
- setting `Cache-Control`, `Vary` or CDN/ISR behavior;
- containerizing the app, adding a health check, or wiring a platform deploy;
- planning a release, a zero-downtime cutover or a rollback;
- diagnosing version skew, missing static assets or a 500 that appears only in production.

## When not to use

- Server `load`, actions, endpoints, hooks or cookie/session logic: use `sveltekit-backend`.
- Routing, universal `load`, client navigation and invalidation: use `sveltekit-rendering`.
- Page and layout UI: use `sveltekit-frontend`.
- Generic container, DNS, TLS or infrastructure method: use `devops-deployment`, `networking` or the platform's own documentation.
- Incident command or postmortem process: use `reliability-incident-response`; rollback mechanics stay here for the SvelteKit artifact.
- Svelte component behavior: use `svelte`.

## Project discovery

Establish before advising. Adapter behavior and config location changed across majors.

| Area | Evidence to collect |
|---|---|
| Versions | `@sveltejs/kit`, adapter package, `svelte`, `vite`, Node and package manager from `package.json` and the lockfile. SvelteKit 3 requires Node `>=22.17`. |
| Target | Hosting platform, container or static host; regions, edge versus serverless, persistent filesystem, memory and timeout limits. |
| Adapter | Read `vite.config.js` (`sveltekit({ adapter: adapter(...) })` on 3.x) or `svelte.config.js` on 1.x/2.x; note adapter options. |
| Rendering split | `prerender`, `ssr`, `csr` exports and `entries`; which routes have actions or personalized data. |
| Environment | `src/env.ts` with `defineEnvVars` and `$app/env/private` / `$app/env/public` on 3.x; legacy `$env/static/*` and `$env/dynamic/*` on 2.x. Where each value is set per environment. |
| Build output | Run the build and inspect the adapter output directory (`build` for node/static by default), manifest and prerendered files. |
| Caching | Reverse proxy/CDN rules, `setHeaders` usage, hashed asset naming and any ISR config. |
| Operations | Health-check path, logs, metrics, deploy command, rollback mechanism and who can trigger it. |
| Acceptance | A URL that returns the expected status and content, an asset that loads, a form that works, and a release that can be reverted. |

If the SvelteKit major or adapter cannot be determined, stop and report it rather than guessing option names.

## Workflow

1. **State the deployment outcome.** Target, traffic, data sensitivity and the success signal (status, latency, form submission, asset availability).
2. **Discover.** Fill the table; run the current build unchanged to capture a baseline.
3. **Choose the adapter by capability, not fashion.** Use the decision table. Confirm the platform actually supports the needed feature (streaming, filesystem, long requests, WebSockets).
4. **Fix the rendering split.** Mark routes `prerender = true` only when every visitor may see the same content; use `'auto'` when a route is both prerenderable and dynamic; keep actions and personalized pages dynamic.
5. **Declare environment variables.** Put every value the app reads in `src/env.ts`, mark only browser-safe ones `public`, add validators, and mark build-time constants `static` deliberately. Never expose a private value through `$app/env/public` or `app.html`.
6. **Configure origin and proxy trust.** Set `paths.origin` or the adapter's origin/header variables so CSRF checks, redirects and URL construction are correct behind a proxy.
7. **Set caching policy.** Long-lived immutable caching for hashed assets; short or no-store for HTML and personalized responses; never cache a response that sets a session cookie.
8. **Add health and observability.** A cheap liveness endpoint plus structured logs and an error id. Verify graceful shutdown in the target.
9. **Build an immutable artifact.** Pin the version name to a commit or release id, keep the artifact, and deploy the same bytes to every environment.
10. **Deploy and verify.** Run smoke checks against the deployed URL; only then shift traffic.
11. **Plan rollback.** Know the previous artifact, the data-migration compatibility story and the exact trigger before the release.

### Choosing an adapter

| Target | Adapter | Key behavior |
|---|---|---|
| Long-running Node server or container | `@sveltejs/adapter-node` | `node build`; `PORT`/`HOST`; origin and proxy headers; graceful shutdown. |
| Fully static or SPA host | `@sveltejs/adapter-static` | All routes prerendered or a `fallback`; `strict` catches missing routes. |
| Vercel | `@sveltejs/adapter-vercel` | Per-route `config`: runtime, regions, memory, `maxDuration`, ISR. |
| Cloudflare Workers | `@sveltejs/adapter-cloudflare` | Wrangler config, `platform` bindings, no filesystem, worker size limits. |
| Netlify | `@sveltejs/adapter-netlify` | `edge`, `nodeVersion`, `split`, `publish`. |
| Unknown/zero-config | `adapter-auto` | Detects a supported platform at build; not a deploy target itself. |

Verify exact adapter names and options against the installed adapter version; do not copy option names from memory.

## Correctness, security and operations

- **Environment is a trust boundary.** Private values must never enter a client bundle. On 3.x a private value is only importable from `$app/env/private`; on 2.x from `$env/static/private` or `$env/dynamic/private`. Grep the built client output for a sentinel secret as a release check.
- **Static versus dynamic.** `static: true` inlines a value at build time; changing it requires a rebuild. Dynamic values are read from the runtime environment. Choose per variable and document it.
- **`.env` is not production config.** Vite loads `.env` in dev and build. `adapter-node` does not load `.env` in production; pass variables from the platform or `node --env-file=.env build`.
- **Origin and proxy headers.** Behind a proxy, set `ORIGIN` (or `paths.origin`) and only trust `PROTOCOL_HEADER`/`HOST_HEADER`/`PORT_HEADER`/`ADDRESS_HEADER` when the proxy is trusted. Otherwise clients can spoof them. A wrong origin surfaces as a CSRF rejection on form POST.
- **Prerender only public content.** Prerendered HTML is shared by every visitor. Never prerender a page that reads a session or query string. Routes with actions cannot be prerendered.
- **Caching must respect identity.** Do not cache authenticated HTML, `Set-Cookie` responses or user-specific JSON. Hashed `_app/immutable` assets are safe for long immutable caching; HTML usually is not. ISR is only for routes where every visitor sees the same content.
- **Static adapter completeness.** Either every route prerenders or you provide a `fallback`; `strict: true` is the default guard. Set `trailingSlash` to match the host, and do not disable `ssr` if you expect prerendered content.
- **Node runtime limits.** `BODY_SIZE_LIMIT` defaults to 512 kb, `SHUTDOWN_TIMEOUT` to 30 s. Handle `SIGTERM`, drain connections and close database pools on `sveltekit:shutdown`.
- **Platform limits.** Serverless functions time out and buffer streams; edge runtimes lack `fs` (use `read` from `$app/server`); memory and bundle-size limits vary. Confirm before designing.
- **Version skew.** Deployments invalidate old assets. Use a deterministic `version.name`, keep old deployments reachable where the platform supports skew protection, and test navigation during a deploy.
- **Least privilege.** Run containers as a non-root user, mount secrets as environment or files rather than baking them into images, and keep build and runtime images separate.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Build passes, platform returns 500 | Read the platform logs; reproduce with `vite preview`; check missing runtime env, origin, and adapter-incompatible features. |
| `Cross-site POST form submissions are forbidden` | Fix `paths.origin`/`ORIGIN` or proxy headers; do not disable CSRF. |
| Static build fails on a non-prerendered route | Add `prerender`, add an `entries` generator, or set a `fallback` and accept SPA behavior. |
| Prerendered page shows another user's data | Remove `prerender` from the route; audit server `load` for cookies and search params. |
| Private env is `undefined` in production | The variable is not set on the platform, or the name/prefix differs; declare it in `src/env.ts` and set it per environment. |
| Secret appears in client JS | Move the import to server-only code; rotate the secret; add a bundle sentinel check. |
| Assets 404 after deploy | Base/asset path mismatch, missing static files, or an old HTML page referencing new hashed assets; redeploy atomically and avoid mixed versions. |
| Cached page leaks a session | Purge the cache, set `Cache-Control: private, no-store` (or an appropriate `Vary`), and stop caching the route. |
| Container dies on deploy or leaks connections | Handle `SIGTERM`, use an init process if needed, set timeouts and close pools on `sveltekit:shutdown`. |
| No rollback path | Keep the previous immutable artifact and a tested platform rollback; make migrations backward compatible before relying on it. |
| Blocked by missing credentials, platform access or version | Report `blocked`, name the missing evidence and the smallest decision needed. |

## Verification and completion criteria

Record **passed**, **failed** or **not run** for each command:

```bash
pnpm build
node build            # adapter-node artifact
curl -i http://localhost:3000/healthz
pnpm exec playwright test
```

Adapter-specific checks, adjusted to the target:

- start the built artifact, not only `vite dev`, and request the home page, a prerendered route and a dynamic route;
- submit a form across the proxy path and confirm the origin check passes;
- verify `Set-Cookie` flags and that a private value never appears in client assets;
- confirm `Cache-Control` and `Vary` on HTML, JSON and hashed assets;
- kill the process with `SIGTERM` and confirm graceful shutdown;
- deploy to a staging target, run smoke checks, then rehearse a rollback.

Complete when:

- the adapter, SvelteKit major, Node version and target limits are recorded;
- the prerender/server split is explicit and justified per route;
- every environment variable is declared, classified and set per environment;
- caching, origin, health and shutdown behavior are verified in a production-like run;
- an immutable artifact and rollback path exist;
- unrun checks and residual risk are reported honestly.

## Related first-party skills

Load on demand; none is mandatory.

- `sveltekit` and `sveltekit-frontend`, `sveltekit-rendering`, `sveltekit-backend` - family entry and ready siblings; this skill owns adapters, environment and release mechanics.
- `devops-deployment` - generic deployment, container and release method.
- `reliability-rollback` and `reliability-incident-response` - rollback policy and incident process around a failed release.
- `security-secrets` - secret storage, rotation and leakage response.
- `authentication-authorization` - session and cookie policy whose behavior the deployment must preserve.
- `testing` - test strategy; Playwright and platform smoke tests are the deployment-level evidence.
- `typescript` - typed adapter config and env declarations.

## External recommendations

None. `catalog/external-skills.yaml` has no SvelteKit- or adapter-specific entry verified at authoring time. Use the official SvelteKit, adapter and platform documentation. Any future external recommendation must be optional, disabled by default, license-checked and never bundled.

## Sources

- SvelteKit documentation: adapters, adapter-node, adapter-static, adapter-vercel, adapter-cloudflare, adapter-netlify, building your app, page options, environment variables and `@sveltejs/kit/vite`. https://svelte.dev/docs/kit (accessed 2026-12-08).
- npm registry: `@sveltejs/kit` 3.5.1, `@sveltejs/adapter-node` 6.0.7, `@sveltejs/adapter-static` 4.0.1, `@sveltejs/adapter-vercel` 7.0.5, `@sveltejs/adapter-netlify` 7.1.1, `@sveltejs/adapter-cloudflare` 9.1.0, `vite` 8.4.2. https://registry.npmjs.org/@sveltejs/kit/latest (accessed 2026-12-08).
- Node.js releases: 26.14.0 LTS and 24.23.0 LTS. https://nodejs.org/dist/index.json (accessed 2026-12-08).
- Exact versions and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Adapters and build output](references/adapters-and-output.md) | Choosing an adapter, reading its output or debugging a platform-specific build |
| [Environment and configuration](references/environment-and-config.md) | Declaring `$app/env` values, handling legacy `$env`, origin/proxy settings or caching headers |
| [Platform deploy and rollback](references/platform-deploy-and-rollback.md) | Containerizing, adding health checks, deploying, verifying or rolling back a release |
| [Failure modes](references/failure-modes.md) | A production-only failure needs a cause, diagnostic and recovery |
| [Sources](references/sources.md) | Verifying a version, URL or date before citing it |
