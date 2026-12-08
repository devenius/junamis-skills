---
name: nuxt-deployment
description: "Use when preparing or reviewing a Nuxt deployment: choosing a Nitro preset for Node, container, serverless or edge, inspecting .output, delivering runtimeConfig and NUXT_ environment variables, deciding what is prerendered or cached at the CDN, handling static fallbacks, adding health and readiness checks, and planning rollback. Covers Nuxt 4 with Nitro 2 and the Nitro 3 migration, and distinguishes build-time from run-time behavior."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nuxt
  category: full-stack
  kind: capability
---

# Nuxt deployment

## Purpose and activation

Own the path from a Nuxt source tree to a running target: pick the Nitro preset that matches the host, know exactly what `.output` contains, decide which routes are prerendered, cached or rendered per request, deliver configuration without baking secrets into the artifact, and leave a verified rollback. The deliverable is a build command, an artifact inventory, an environment manifest, a cache policy, a health check, and a rollback that was tested or honestly reported as untested.

Activate when:

- choosing or changing a Nitro preset, `NITRO_PRESET`, or the deployment target;
- preparing a Docker image, a Node server, a serverless function or an edge deployment;
- deciding what to prerender and what to serve dynamically, or why a route is stale;
- configuring `runtimeConfig` and `NUXT_*` variables per environment;
- wiring CDN caching, `swr`, `isr`, or cache invalidation on deploy;
- adding health, readiness or startup checks to a container or platform;
- a deploy succeeded but the app is unreachable, unbounded, or serving the wrong build;
- planning a rollback or an incident response for a bad release.

The task belongs here when the question is **how the built application reaches a runtime and behaves there**. It does not belong here when the question is handler logic, page rendering, or a generic CI pipeline that is not Nuxt-specific.

## When not to use

- **Server route logic, validation, sessions or database access.** Use `nuxt-backend`.
- **`useFetch`/`useAsyncData` semantics, payloads or route-rule cache design inside the app.** Use `nuxt-data-rendering`; this skill covers the operational effect at the CDN and runtime.
- **Pages, layouts, components or hydration.** Use `nuxt-frontend` or `nuxt`.
- **Hosting account, DNS, TLS, cluster provisioning or generic rollout.** Use `devops`, `devops-deployment`, `networking` or the platform skill.
- **Incident command, postmortem or rollback policy beyond Nuxt.** Use `reliability-incident-response` and `reliability-rollback`.
- **Image, font or Core Web Vitals optimization.** Use `performance` after the deployment is correct.
- **Vue or TypeScript semantics.** Use `vue` or `typescript`.

## Project discovery

Record evidence before changing a preset.

| Area | Evidence to collect |
|---|---|
| Versions | `nuxt`, `nitropack` or `nitro`, `node` and the package manager, from the lockfile and `node --version`. |
| Server builder | Nitro 2 (default), Nitro 3 (opt-in from Nuxt 4.7), or another builder; whether `nuxt/server` is available (4.6+). |
| Current target | `nitro.preset`, `NITRO_PRESET`, host configuration, Dockerfile, platform config, `NITRO_*` variables in use. |
| Rendering intent | `ssr`, `routeRules`, `prerender.routes`/`ignore`, `crawlLinks`, `pages` and any `defineRouteRules`. |
| Build commands | The exact `build`, `generate`, `preview` and `postinstall` scripts, and whether `nuxt generate` or `nuxt build` is used. |
| Artifact | What `.output/server` and `.output/public` contain, output size, and whether a server entry exists. |
| Environment | Every `runtimeConfig` key, its `NUXT_*` variable name, which are secrets, and where each environment sets them. |
| Host constraints | Port and host binding, health probes, request and cold-start timeouts, memory and CPU, persistent disk, connection limits, IPv4/IPv6. |
| Cache/CDN | CDN in front or not, cache headers, `swr`/`isr` rules, invalidation on deploy, compression or script injection by the CDN. |
| Database | Connection string source, pool limits, migrations that must run before or after the release. |
| Rollback | How the previous artifact is kept, how traffic moves back, and whether a migration is backward compatible. |
| Acceptance | The URL, status, content check and probe that prove the release works. |

If the target or the Nuxt/Nitro major cannot be established where the advice depends on it, stop and report the missing evidence rather than guessing.

### Version gates

| Installed version | Behaviour that changes the design | Discovery and fallback |
|---|---|---|
| Nuxt 4.7+ | Nitro 3 can be enabled by adding `nitro` to dependencies; presets and APIs differ from Nitro 2. | Check `package.json`. Nitro 3 is a release candidate in this line; use a branch and re-verify preset names. |
| Nuxt 4.6+ | `nuxt/server` decouples server code from the builder; the server builder is a deployment choice. | On older Nuxt, the builder is fixed to the bundled Nitro. |
| Nuxt 4 | `app/` for the Vue side, `server/` at root; `nuxt generate` semantics as documented for 4.x. | Nuxt 3 is end of life (2026-07-31); do not apply its defaults silently. |
| Nitro 2 (`nitropack`) | Stable line at check time; node server is the default production preset. | Read the installed Nitro docs for preset names. |
| Nitro 3 | Release candidate; package renamed, H3 v2, some presets renamed, Node.js 22.22+ required. | Confirm each preset in the installed package; do not invent a preset name. |
| `compatibilityVersion: 5` | Runtime-config environment coercion and payload extraction defaults change. | Read the installed docs before changing either. |

## Workflow

1. **State the outcome.** One sentence: which URL must serve which app, with which freshness and which failure behavior.
2. **Discover the target.** Fill the table. Confirm whether the target is Node, container, serverless, edge or static, and whether a CDN sits in front.
3. **Decide the rendering shape.** Choose per route: prerender, `swr`, `isr`, client-only or server-rendered. Write it as route rules and record why. Authorization never depends on a route rule.
4. **Choose the preset.** Prefer zero-config detection in CI; otherwise set `NITRO_PRESET` (or the `--preset` argument, or `nitro.preset`) to a preset verified in the installed Nitro. Do not mix a host-specific preset with a host that cannot serve it.
5. **Build the artifact.** Run the project's build. Inspect `.output`: is there a server entry, which public assets exist, which routes were prerendered, how large is the output.
6. **Manifest the environment.** List each runtime key, its `NUXT_*` name, whether it is secret, and its value source per environment. Leave private defaults empty in config. Set a stable `NUXT_APP_SECRET` per environment.
7. **Configure the runtime.** Port, host, shutdown, pool limits, compatibility date and platform flags. Do not rely on `.env` in production.
8. **Smoke test the real artifact.** Start the built server locally with production-like variables, then exercise the page, an API route, a 404 and an authenticated route.
9. **Deploy and verify.** Watch the rollout, hit the health and readiness endpoint, check logs and cache headers, and confirm the served build id or version.
10. **Keep rollback ready.** Retain the previous artifact, know the traffic switch, and make migrations backward compatible. If a rollback cannot be done, say so before deploying.

## Correctness, security and operations

- **Build-time versus run-time.** Anything read from `process.env` at build time is baked into the artifact. Private values must arrive at run time through `runtimeConfig`/`NUXT_*`. `.env` is not read by the built server.
- **Public config is public.** `runtimeConfig.public` is serialized into the payload and sent to clients. Never put a secret there.
- **Choose the preset for the target, not the tutorial.** A host-specific preset on a host that does not support it can still build but receive no traffic. Verify the hosting platform's expected entry and port.
- **Prerendering changes the contract.** A fully prerendered deployment has no server endpoints. `nuxt generate` cannot also serve API routes. Hybrid rules need a server.
- **Payloads are part of the cache.** Prerendered and ISR/SWR routes emit `_payload.json`; a CDN must cache or invalidate them with the HTML or client navigation serves stale data.
- **Cache keys carry identity.** Never let a shared CDN cache an authenticated response. Use `no-store` or a private key that includes the identity.
- **Health checks are not automatic.** No standard built-in health endpoint is documented for this line; add a lightweight server route such as `server/routes/health.get.ts`. Keep liveness cheap and dependency-free; put database checks in a separate readiness route with a timeout. Point the orchestrator at both.
- **Bind correctly.** In a container, listen on the interface the platform reaches. `NITRO_HOST`/`HOST` overrides the default; leaving it wrong makes the app unreachable even though it runs.
- **Shut down gracefully.** The Node server handles `SIGINT`/`SIGTERM` with a timeout by default; tune `NITRO_SHUTDOWN_*` for long requests and in-flight work.
- **Node and runtime floors.** Node.js 26.14.0 was Active LTS at check time; Nitro 3 requires Node.js 22.22+. Read the installed `engines` rather than assuming.
- **Compatibility date.** It locks platform behavior; change it deliberately and re-test.
- **Immutability.** Each deploy is a new artifact. Do not edit files in `.output`; it is recreated on every build.
- **CDN transforms.** Cloudflare's Rocket Loader and Email Address Obfuscation are documented to cause re-rendering or hydration problems; disable them for Nuxt.
- **SEO is a deployment concern too.** Canonical URLs, `robots.txt` and sitemaps must reflect the production origin; a prerendered page with the wrong `baseURL` is indexed wrongly.
- **Rollback includes data.** A new schema that old code cannot read makes rollback impossible. Sequence migrations for backward compatibility.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| App builds but the host serves 404 or no traffic | Check the preset against the host, the expected entry file, the port and the base path. |
| Container runs but is unreachable | Bind to the platform interface (`NITRO_HOST`/`HOST`), verify the port mapping and the probe target. |
| Works locally, fails deployed | Compare Node version, environment variables, CDN behavior and the actual artifact; reproduce with the built output. |
| Secret missing or wrong type | Check the `NUXT_` name, the declared key, `destr` casting and whether a schema is active; confirm the process has the variable. |
| Stale page after deploy | Check prerender, CDN and `swr`/`isr` caches, payload files, and invalidation; do not assume a deploy purges everything. |
| Memory or connection exhaustion | Bound the pool for the number of instances, check serverless fan-out, and watch cold starts and concurrency. |
| Prerender fails on one route | Read the route and the failing data dependency; make the route dynamic or fix the data. Do not ignore the build error. |
| Health probe kills a slow start | Separate startup/readiness from liveness, raise the startup budget, and avoid heavy dependency checks in liveness. |
| Rollback breaks because of a migration | Roll forward with a compatible fix, or restore the database with an approved plan; do not pretend the old artifact is safe. |
| Wrong preset left in config | Remove the stale `nitro.preset` and `NITRO_PRESET`; confirm the host's detected preset. |
| Unknown target or version | Report `blocked`, name the missing evidence, and list what was verified locally. |

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
pnpm build
node .output/server/index.mjs          # with production-like env
curl -i http://localhost:3000/
curl -i http://localhost:3000/api/your-route
curl -i http://localhost:3000/does-not-exist
```

For a preset build, rebuild with the target and inspect the artifact:

```bash
NITRO_PRESET=<verified-preset> pnpm build
find .output -maxdepth 3 -type f | head -50
```

On the deployed target, capture the response status, a cache header, the health endpoint and the served version, and confirm the logs show the same request.

Complete when:

- the Nuxt, Nitro and Node versions and the target are recorded with evidence;
- the preset matches the host and the artifact inventory is known;
- the rendering and cache policy is written per route and does not cache authenticated responses;
- every runtime key has a name, a secret classification and a value source per environment;
- the built server was exercised locally and the deployed target was probed;
- a health/readiness endpoint exists or the absence is reported;
- rollback is described and tested, or explicitly reported as untested;
- unknowns and residual risk are listed with the next check.

## Related first-party skills

Load on demand; none is mandatory.

- `nuxt` — family entry point when the task spans more than deployment.
- `nuxt-backend` and `nuxt-data-rendering` — ready siblings for server routes and for data fetching, prerender and cache semantics.
- `nuxt-frontend` — ready sibling for hydration symptoms that look like deployment bugs.
- `nodejs` and `devops` with `devops-deployment` — runtime, containers, rollout and health checks.
- `reliability-rollback` and `reliability-incident-response` — rollback and incident policy beyond Nuxt.
- `security` and `security-secrets` — secret handling and threat modelling.
- `database` and `database-transactions` — migrations and data safety during rollback.
- `performance` and `testing` — measurement and test strategy.
- `typescript` and `vue` — contract typing and app semantics.

## External recommendations

None. No Nuxt-specific external skill is registered in `catalog/external-skills.yaml`; use official Nuxt, Nitro and Node.js documentation plus this skill's first-party guidance.

## Sources

- Nuxt documentation, "Deployment", accessed 2026-12-08: <https://nuxt.com/docs/4.x/getting-started/deployment>.
- Nuxt documentation, "Rendering Modes", accessed 2026-12-08: <https://nuxt.com/docs/4.x/guide/concepts/rendering>.
- Nuxt documentation, "Prerendering", accessed 2026-12-08: <https://nuxt.com/docs/4.x/getting-started/prerendering>.
- Nuxt documentation, "Runtime Config", accessed 2026-12-08: <https://nuxt.com/docs/4.x/guide/going-further/runtime-config>.
- Nuxt documentation, ".env", accessed 2026-12-08: <https://nuxt.com/docs/4.x/directory-structure/env>.
- Nuxt documentation, ".output", accessed 2026-12-08: <https://nuxt.com/docs/4.x/directory-structure/output>.
- Nuxt documentation, "Server Engine", accessed 2026-12-08: <https://nuxt.com/docs/4.x/guide/concepts/server-engine>.
- Nitro documentation, "Deploy", accessed 2026-12-08: <https://nitro.build/deploy>.
- Nitro documentation, "Node.js" runtime, accessed 2026-12-08: <https://nitro.build/deploy/runtimes/node>.
- Nitro documentation, "Migration Guide", accessed 2026-12-08: <https://nitro.build/docs/migration>.
- Nuxt releases, v4.7.1 published 2026-11-30: <https://github.com/nuxt/nuxt/releases/tag/v4.7.1>.
- Node.js releases, 26.14.0 (Lithium, Active LTS) and schedule, accessed 2026-12-08: <https://nodejs.org/en/about/previous-releases>.

Versions checked on 2026-12-08: Nuxt 4.7.1 latest stable, Nitro 2 stable line `nitropack` 2.13.6, Nitro 3 release candidate 3.0.261103-rc, Node.js 26.14.0 Active LTS. The project's lockfile and host documentation always outrank these notes.

## Reference map

| File | Load when |
|---|---|
| [Presets and targets](references/presets-and-targets.md) | Choosing a Nitro preset for Node, container, serverless, edge or static hosting, and inspecting `.output` |
| [Environment and runtime config](references/environment-and-runtime-config.md) | Mapping `runtimeConfig` to `NUXT_*`, separating build time from run time, and handling secrets |
| [Prerender, cache and CDN](references/prerender-cache-and-cdn.md) | Deciding what is prerendered, `swr`/`isr`, payload files, static fallbacks and invalidation |
| [Operations and rollback](references/operations-and-rollback.md) | Health and readiness checks, port binding, graceful shutdown, observability and release rollback |
| [Sources](references/sources.md) | Checking the exact page, version or date behind a claim |
