# Next.js sources

## When to load this reference

Load when you need the exact Next.js, React or platform page behind a claim, when recording review evidence, or when checking whether a statement is documented, observed or assumed. The project outranks every entry here.

## Source register

| Source | Supports | Date | Checked |
|---|---|---|---|
| [Upgrading: Version 16](https://nextjs.org/docs/app/guides/upgrading/version-16) | Async request APIs, `proxy`, caching changes, Turbopack default, removed runtime config, image defaults, `default.js`, lint removal | 2026-12-04 | 2026-12-07 |
| [Caching](https://nextjs.org/docs/app/getting-started/caching) | Cache Components, `use cache`, `cacheLife`, `cacheTag`, prerendering | 2026-12-03 | 2026-12-07 |
| [Self-Hosting](https://nextjs.org/docs/app/guides/self-hosting) | Shared cache, encryption key, deployment ID, streaming constraints | 2026-12-03 | 2026-12-07 |
| [Deploying](https://nextjs.org/docs/app/getting-started/deploying) | Node, Docker, static export and adapter targets | 2026-08-06 | 2026-12-07 |
| [Authentication](https://nextjs.org/docs/app/guides/authentication) | Session checks, layout limitations, authorization placement | 2026-12-03 | 2026-12-07 |
| [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) | `"use client"` placement, serialization and boundary rules | Living | 2026-12-07 |
| [Route groups](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups) | `(group)` semantics and URL behavior | Living | 2026-12-07 |
| [Parallel routes](https://nextjs.org/docs/app/api-reference/file-conventions/parallel-routes) | `@slot`, simultaneous rendering and `default.js` | Living | 2026-12-07 |
| [Intercepting routes](https://nextjs.org/docs/app/api-reference/file-conventions/intercepting-routes) | `(.)`, `(..)`, `(...)` and modal-over-list behavior | Living | 2026-12-07 |
| [default](https://nextjs.org/docs/app/api-reference/file-conventions/default) | Fallback UI for parallel slots on direct load | Living | 2026-12-07 |
| [proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) | File name, export, matcher and Node-only runtime | Living | 2026-12-07 |
| [Route Handlers](https://nextjs.org/docs/app/api-reference/file-conventions/route) | `route.ts`, HTTP methods and request handling | Living | 2026-12-07 |
| [Server Actions](https://nextjs.org/docs/app/guides/server-actions) | Mutation shape, validation, exposure and progressive enhancement | Living | 2026-12-07 |
| [revalidateTag](https://nextjs.org/docs/app/api-reference/functions/revalidateTag) | Tag invalidation and the cacheLife profile argument | Living | 2026-12-07 |
| [cacheComponents](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents) | Cache Components model and uncached-data build errors | Living | 2026-12-07 |
| [Image component](https://nextjs.org/docs/app/api-reference/components/image) | Image defaults, `localPatterns`, `qualities` and deprecations | Living | 2026-12-07 |
| [Pages Router routing](https://nextjs.org/docs/pages/building-your-application/routing) | Pages Router conventions and coexistence | Living | 2026-12-07 |
| [App Router migration](https://nextjs.org/docs/app/guides/migrating/app-router-migration) | Moving routes and data functions from Pages to App | Living | 2026-12-07 |
| [React Server Components](https://react.dev/reference/rsc/server-components) | Server Component model, serialization and constraints | Living | 2026-12-07 |
| [`'use client'`](https://react.dev/reference/rsc/use-client) | Client module graph and boundary placement | Living | 2026-12-07 |
| [Rendering on the web](https://web.dev/articles/rendering-on-the-web) | Client, server, static, streaming and hydration trade-offs | 2026-01-05 | 2026-12-07 |
| [Web Vitals](https://web.dev/articles/vitals) | LCP, INP and CLS definitions and thresholds | 2024-10-31 | 2026-12-07 |
| [MDN: HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching) | Shared versus private cache semantics | Living | 2026-12-07 |

## Version statements used in this skill

- **Next 16 requires Node.js 20.9+, TypeScript 5.1+ and Chrome/Edge/Firefox 111+ or Safari 16.4+.** Older majors have different floors.
- **Turbopack is the default for `next dev` and `next build` in 16.** A custom webpack config makes the default build fail; `--webpack` is the opt-out. In 15, Turbopack dev was stable and build support was opt-in.
- **Request APIs are fully async in 16.** `cookies()`, `headers()`, `draftMode()`, `params` and `searchParams` are Promises; synchronous access is removed. Next 15 allowed sync access with warnings; 13–14 were synchronous.
- **`middleware` is renamed `proxy` in 16.** The export is `proxy`, and it runs on the Node.js runtime only. Edge middleware still requires `middleware`; `skipMiddlewareUrlNormalize` becomes `skipProxyUrlNormalize`.
- **Caching APIs changed in 16.** `cacheLife` and `cacheTag` are stable; `revalidateTag(tag, profile)` requires a cacheLife profile and the one-argument form is deprecated; `updateTag(tag)` is Server Actions-only; `refresh()` refreshes the client router from an action.
- **`cacheComponents: true` replaces the experimental PPR, `dynamicIO` and `useCache` flags in 16.** It is not a rename-only change and can surface uncached-data build errors.
- **Next 16 ships React 19.2 features through React Canary.** React Compiler support is stable behind `reactCompiler: true` but is not enabled by default.
- **Next 15 reversed fetch defaults.** `fetch` and Route Handler `GET` are not cached by default; client router cache defaults changed. Cached-fetch advice from 13–14 is wrong on 15+.
- **`next lint` is removed in 16.** `eslint-config-next@16` requires ESLint 9+ (`16.4.0+` supports ESLint 10); flat config is the default. `serverRuntimeConfig` and `publicRuntimeConfig` are also removed; read `process.env` on the server and use `NEXT_PUBLIC_` for client values, with `connection()` for request-time reads.
- **Every parallel-route slot needs `default.js` in 16; builds fail without it.** Next 16 also stops overriding global `scroll-behavior` (`data-scroll-behavior="smooth"` restores it), and `next build` no longer reports `size` or `First Load JS`.
- **AMP, `unstable_rootParams` and some `devIndicators` options are removed in 16;** use `next/root-params` where relevant.
- **`next/image` defaults changed in 16.** Local images with query strings need `images.localPatterns.search`; `minimumCacheTTL` defaults to 4 hours; `imageSizes` no longer includes 16; `qualities` defaults to `[75]`; local IP optimization requires `dangerouslyAllowLocalIP`; `maximumRedirects` defaults to 3; `next/legacy/image` and `images.domains` are deprecated.

## How to use sources

1. **Prefer the project.** The lockfile, installed package, build output and observed behavior outrank documentation.
2. **Cite the claim.** Name the page and its date or version; a link without a date is not evidence for a living document.
3. **Separate documented fact, project observation and assumption.** Label the third.
4. **Do not launder numbers.** A published threshold or a build-log size is not a measurement of this route.
5. **Do not cite an unopened page.** If it cannot be reached, say so and keep the claim unverified.
6. **Record the access date;** undated claims cannot be re-checked.

## What this skill does not source

- Child-specific procedures for rendering, data access, caching, authentication, middleware and deployment: use the matching `nextjs-*` reference.
- General React component, hook and state semantics: use `react` and `react-*`.
- Test strategy and tool setup: use `testing` (planned) and `playwright-setup` (planned) when ready.
- Vercel operations: use `vercel` (planned).

## Maintenance note

Re-check when a major ships, the upgrade guide changes, or the target changes. Record page and access dates; do not update from memory or a search snippet.

## Sources

- Next.js documentation, "Upgrading: Version 16", page last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js documentation, "Caching" (2026-12-03), "Self-Hosting" (2026-12-03), "Deploying" (2026-08-06) and "Authentication" (2026-12-03). https://nextjs.org/docs — accessed 2026-12-07.
- Next.js documentation, App Router conventions for layouts, route groups, parallel and intercepting routes, `default`, `proxy`, Route Handlers and Server Actions, living documentation. https://nextjs.org/docs/app — accessed 2026-12-07.
- Next.js documentation, Pages Router routing and App Router migration, living documentation. https://nextjs.org/docs/pages and https://nextjs.org/docs/app/guides/migrating/app-router-migration — accessed 2026-12-07.
- React documentation, "Server Components" and "`'use client'`", living documentation. https://react.dev/reference/rsc/server-components — accessed 2026-12-07.
- web.dev, "Rendering on the web" (2026-01-05) and "Web Vitals" (2024-10-31). https://web.dev — accessed 2026-12-07.
- MDN, "HTTP caching", living documentation. https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching — accessed 2026-12-07.
