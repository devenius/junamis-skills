# Nuxt backend sources

## When to load this reference

Load when you need the exact page, version or date behind a claim, when recording review evidence, or when deciding whether a statement is documented, observed or assumed. The project's lockfile and installed packages outrank every entry here.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [server directory](https://nuxt.com/docs/4.x/directory-structure/server) | `server/api`, `server/routes`, middleware, plugins, utils, types, `#server`, cookies, runtime config, Nitro config | Nuxt 4 docs | 2026-12-08 |
| [Runtime Config](https://nuxt.com/docs/4.x/guide/going-further/runtime-config) | Private/public config, `NUXT_*` overrides, `destr` casting, schema validation, `appSecret` | Nuxt 4.7 docs | 2026-12-08 |
| [Server Imports](https://nuxt.com/docs/4.x/guide/going-further/server-imports) | `nuxt/server` surface, validation, sessions, `deriveSecret`, portability limits | Nuxt 4.6+ | 2026-12-08 |
| [useCookie](https://nuxt.com/docs/4.x/api/composables/use-cookie) | Cookie options and defaults, server-route cookie helpers | Nuxt 4 docs | 2026-12-08 |
| [createError](https://nuxt.com/docs/4.x/api/utils/create-error) | Error shape, `statusText` versus `message`, `data` propagation | Nuxt 4 docs | 2026-12-08 |
| [Error Handling](https://nuxt.com/docs/4.x/getting-started/error-handling) | Error page, `createError`, `showError`, `clearError`, `NuxtErrorBoundary` | Nuxt 4 docs | 2026-12-08 |
| [Server Engine](https://nuxt.com/docs/4.x/guide/concepts/server-engine) | Nitro role, `$fetch` in-process calls, typed routes, standalone output | Nuxt 4 docs | 2026-12-08 |
| [Rendering Modes](https://nuxt.com/docs/4.x/guide/concepts/rendering) | Route rules, `cors`, `headers`, `redirect`, `proxy`, `swr`, `isr`, `prerender`, `ssr` | Nuxt 4 docs | 2026-12-08 |
| [.env](https://nuxt.com/docs/4.x/directory-structure/env) | Dev/build/generate loading, production responsibility, preview behavior | Nuxt 4 docs | 2026-12-08 |
| [Nuxt v4.7.1 release](https://github.com/nuxt/nuxt/releases/tag/v4.7.1) | Latest stable version at check time | v4.7.1, 2026-11-30 | 2026-12-08 |
| [Nitro Server Routes](https://nitro.build/guide/routing) | Filesystem routing, params, methods, route meta, execution order | Nitro docs | 2026-12-08 |
| [Nitro Migration Guide](https://nitro.build/docs/migration) | Nitro 2 to 3: package rename, removed auto-imports, H3 v2, Node floor | Nitro v3 RC | 2026-12-08 |
| [Node.js previous releases](https://nodejs.org/en/about/previous-releases) | Supported release lines and schedule | 26.14.0 LTS current at check | 2026-12-08 |

## Version statements used in this skill

- **Nuxt 4.7.1 is the latest stable Nuxt at check time** (released 2026-11-30). The Nuxt 4 line is current; Nuxt 5 is in development on Nitro 3.
- **Nitro 2 is the default server engine for Nuxt 4**, shipped as `nitropack`; the stable line was 2.13.6 at check time. **Nitro 3** is a release candidate (3.0.261103-rc, published 2026-11-03) and can be opted into on Nuxt 4.7+ by adding `nitro` to dependencies. Nuxt 5 is built on Nitro 3.
- **`nuxt/server` ships from Nuxt 4.6.** It is the builder-agnostic import surface; older projects use h3 and Nitro imports directly.
- **Nitro 3 removes auto-imports, renames the package to `nitro`, moves to H3 v2 and requires Node.js 22.22+.** Import explicitly and re-check presets and helpers.
- **Nuxt 3 reached end of life on 2026-07-31.** Its conventions are legacy.
- **Node.js 26.14.0 (Lithium) is Active LTS at check time** (released 2026-11-30); 24.23.0 and 22.23.5 are Maintenance LTS. Nuxt and Nitro may declare a different minimum in `engines`; read the installed package.
- **Nuxt 4.6 introduced sealed sessions** through `nuxt/server`, with `appSecret` and a 4096-byte cookie limit. h3 has separate same-named helpers.
- **Nuxt 4.7 added runtime-config schema validation** and changed environment-variable coercion under `compatibilityVersion: 5`.

## How to use sources

1. Prefer the project: lockfile, installed package, build output and observed request behavior.
2. Cite the page and its version or date; a link alone is not evidence for a living document.
3. Separate documented fact, project observation and assumption, and label the third.
4. Do not copy a version number or default from memory into a skill; verify it or say it is unverified.
5. Do not cite a page that was not opened; record that it was unreachable instead.
6. Record the access date so the claim can be re-checked.

## What this reference does not cover

Vue reactivity, page rendering and hydration belongs to `nuxt-frontend`; `useFetch`/`useAsyncData` and cache policy to `nuxt-data-rendering`; presets, environment delivery at deploy time and rollback to `nuxt-deployment`. Generic HTTP, validation, authentication and transaction design belong to their own first-party skills.
