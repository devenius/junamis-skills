# Middleware or proxy

## When to load this reference

Load when choosing between `middleware.ts` and `proxy.ts`, when a project uses edge APIs and is considering the Next.js 16 rename, when a renamed configuration flag no longer applies, or when planning a migration without changing routing behaviour. Do not load it for matcher design or redirect semantics; use the dedicated references.

## Naming and runtime matrix

| Next.js | Supported file | Function export | Runtime | Can it be edge? |
|---|---|---|---|---|
| 16.x | `proxy.ts` / `proxy.js` | `proxy` (default or named) | Node.js, fixed | No in `proxy`; keep `middleware` if edge is required |
| 16.x | `middleware.ts` (deprecated) | `middleware` | Edge (older convention) | Yes, under the older convention |
| 15.x | `middleware.ts` | `middleware` | Edge by default; Node.js opt-in from 15.2 experimental / 15.5 stable | Both, subject to the exact minor |
| 13.x–14.x | `middleware.ts` | `middleware` | Edge (`experimental-edge` or `edge`) | Yes |
| Static export | none | none | n/a | No proxy support |

In Next.js 16, `proxy` runs on the Node.js runtime and the `runtime` configuration option is not available; setting it throws. The rename clarifies that this is a network boundary in front of the app, not Express-style middleware. It does not make the layer a security or data boundary.

## Version discovery

1. Read `next/package.json` from the project, not the latest docs.
2. Find the file at the project root or under `src/`, next to `app/` or `pages/`.
3. Search for `export const config`, `runtime`, `experimental-edge`, `middleware`, `proxy` and the `skip*` flags.
4. Read the deployment target: Node server, Docker, static export, adapter or platform edge.
5. Reproduce one real request through the running app before changing the convention.

If the version, runtime or host topology is unknown, stop before renaming. A file rename that silently drops edge support is a production incident.

## Migration procedure

1. **Record the baseline.** Path, method, host, query, cookies, response status and every header for representative requests, including an asset, an API route and a locale path.
2. **Decide the runtime.** If edge is required, keep `middleware` and document why. If Node is acceptable, plan the `proxy` move.
3. **Run the codemod.** `npx @next/codemod@canary middleware-to-proxy .` renames the file and function. The version 16 upgrade codemod can also handle renamed config flags.
4. **Rename flags.** `skipMiddlewareUrlNormalize` becomes `skipProxyUrlNormalize`. Search `next.config.*` for any `middleware`-named option and confirm the replacement in the installed version.
5. **Recheck imports.** In Node-only `proxy`, an import that previously failed on edge may now work, but a database client or heavy package still does not belong here. Confirm the bundle and cold-start cost.
6. **Replay the baseline.** Compare status, `Location`, cookies and headers for every recorded request, including preview hosts and prefetches.
7. **Roll back if behaviour changes.** Restore the file and config together; do not leave a half-renamed project.

## What the rename does not change

- The execution position: before routing and rendering, on every matched request.
- The matcher grammar and the need to exclude assets.
- The fact that a redirect is not authorization.
- The absence of a request body in the normal flow and the unsuitability for database work.
- The ordering relative to `next.config` headers, redirects, rewrites and the filesystem.

## Platform support

| Deployment | Support |
|---|---|
| Node.js server | Yes |
| Docker container | Yes |
| Static export | No |
| Adapters | Platform-specific; verify with the adapter |

For self-hosting, confirm the proxy is enabled and reachable in the actual server topology. A CDN or reverse proxy may terminate the request before Next.js sees it, so the effective rule may be the CDN's, not `proxy.ts`.

## Migration checklist

- [ ] Installed Next.js version and exact minor are recorded.
- [ ] Existing file, export name, runtime and matcher are recorded.
- [ ] Edge requirement is confirmed or explicitly dropped.
- [ ] Codemod (or manual rename) changed the file and function together.
- [ ] `skipMiddlewareUrlNormalize` and other renamed flags are updated.
- [ ] No database, Node-only secret or heavy dependency was added.
- [ ] Representative requests before and after match on status, location, cookies and headers.
- [ ] Preview, production, asset, API, locale and prefetch paths are covered.
- [ ] Rollback is a single revert of code and configuration.

## Sources

- Next.js, "proxy.js" (runtime, migration, version history, platform support), last updated 2026-12-01. https://nextjs.org/docs/app/api-reference/file-conventions/proxy — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16" (`middleware` → `proxy` and renamed flags), last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js, "How to handle redirects in Next.js" (ordering with `next.config`), last updated 2026-11-23. https://nextjs.org/docs/app/guides/redirecting — accessed 2026-12-07.
- Next.js, "How to implement authentication in Next.js" (proxy is optimistic and Node-based), last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- MDN, "HTTP routing" and "Redirections in HTTP", living documentation. https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections — accessed 2026-12-07.
