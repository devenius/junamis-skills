# Nuxt deployment sources

## When to load this reference

Load when you need the exact page, version or date behind a deployment claim, when recording release evidence, or when deciding whether a statement is documented, observed or assumed. The host's own documentation and the project's lockfile outrank every entry here.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [Deployment](https://nuxt.com/docs/4.x/getting-started/deployment) | Node preset, entry point, port/host variables, cluster, static hosting, presets, CDN proxy notes | Nuxt 4 docs | 2026-12-08 |
| [Rendering Modes](https://nuxt.com/docs/4.x/guide/concepts/rendering) | Hybrid rendering, route rules, `swr`/`isr`, static fallbacks, edge-side rendering, payload notes | Nuxt 4 docs | 2026-12-08 |
| [Prerendering](https://nuxt.com/docs/4.x/getting-started/prerendering) | Crawler, selective prerender, route rules, payload extraction, hooks | Nuxt 4 docs | 2026-12-08 |
| [Runtime Config](https://nuxt.com/docs/4.x/guide/going-further/runtime-config) | `NUXT_*` overrides, casting, schema, `appSecret`, server read-only behavior | Nuxt 4.7 docs | 2026-12-08 |
| [.env](https://nuxt.com/docs/4.x/directory-structure/env) | Dev/build/generate loading, production responsibility, preview | Nuxt 4 docs | 2026-12-08 |
| [.output](https://nuxt.com/docs/4.x/directory-structure/output) | Build output purpose and immutability | Nuxt 4 docs | 2026-12-08 |
| [Server Engine](https://nuxt.com/docs/4.x/guide/concepts/server-engine) | Nitro role and standalone server output | Nuxt 4 docs | 2026-12-08 |
| [Nitro Deploy](https://nitro.build/deploy) | Preset selection, zero-config providers, compatibility date | Nitro docs | 2026-12-08 |
| [Nitro Node.js runtime](https://nitro.build/deploy/runtimes/node) | Node presets, port/host/socket, TLS, shutdown variables, cluster workers | Nitro docs | 2026-12-08 |
| [Nitro Migration Guide](https://nitro.build/docs/migration) | Nitro 2 to 3 changes, preset renames, Node floor | Nitro v3 RC | 2026-12-08 |
| [Nuxt v4.7.1 release](https://github.com/nuxt/nuxt/releases/tag/v4.7.1) | Latest stable version at check time | v4.7.1, 2026-11-30 | 2026-12-08 |
| [Node.js previous releases](https://nodejs.org/en/about/previous-releases) | Supported release lines and schedule | 26.14.0 LTS current at check | 2026-12-08 |

## Version statements used in this skill

- **Nuxt 4.7.1 is the latest stable Nuxt at check time** (2026-11-30). Nuxt 5 is in development on Nitro 3.
- **Nitro 2 (`nitropack`) is the default in Nuxt 4**; the stable line was 2.13.6 at check time. **Nitro 3** is a release candidate (3.0.261103-rc, 2026-11-03) and is opt-in on Nuxt 4.7+ by adding `nitro` to dependencies.
- **The Node server preset `node_server` is the default production output.** `node_cluster` and `node_middleware` are separate presets. Preset names must be verified in the installed Nitro, because Nitro 3 renamed some.
- **Port and host come from `NITRO_PORT`/`PORT` and `NITRO_HOST`/`HOST`.** Graceful shutdown is controlled by `NITRO_SHUTDOWN_*`.
- **`.env` is not read by the built server.** Runtime configuration must be supplied by the environment.
- **No standard built-in health endpoint is documented** in the Nuxt 4.7 or Nitro pages checked; implement `server/routes/health.get.ts` and a separate readiness route.
- **Nuxt 3 reached end of life on 2026-07-31.** Its deployment defaults are legacy.
- **Node.js 26.14.0 (Lithium) is Active LTS at check time** (2026-11-30); 24.23.0 and 22.23.5 are Maintenance LTS. Nitro 3 requires Node.js 22.22+. Read the installed `engines`.

## How to use sources

1. Prefer the observed target: the built artifact, response headers, logs and the host's documentation.
2. Cite the page and its version or date; a bare link is not evidence for a living document.
3. Separate documented fact, project observation and assumption, and label the third.
4. Do not copy preset names, defaults or version numbers from memory; verify them.
5. Do not cite a page that was not opened; record that it was unreachable.
6. Record the access date so the claim can be re-checked.

## What this reference does not cover

Server handler design belongs to `nuxt-backend`; `useFetch`/`useAsyncData` and in-app cache semantics to `nuxt-data-rendering`; UI, routing and hydration to `nuxt-frontend`; generic rollout, incident command and rollback policy to `devops-deployment`, `reliability-incident-response` and `reliability-rollback`.
