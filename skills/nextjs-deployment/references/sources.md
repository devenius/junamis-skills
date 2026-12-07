# Next.js deployment sources and version register

## When to load this reference

Load when a deployment claim depends on a Next.js version or platform capability, or when you need the official source behind output modes, cache handlers, encryption keys, deployment IDs or Proxy runtime behaviour.

## Discovery commands

```bash
node -p "require('next/package.json').version"
node -p "process.version"
pnpm list next react react-dom --depth 0
rg -n "output|cacheHandler|cacheHandlers|deploymentId|generateBuildId|adapterPath|serverRuntimeConfig" next.config.*
rg -n "NEXT_PUBLIC_|NEXT_SERVER_ACTIONS_ENCRYPTION_KEY|NEXT_DEPLOYMENT_ID" . --glob '!node_modules'
rg -n "['\"]use server['\"]|after\\(|connection\\(" app src
```

Read the installed version and the target's documentation. The latest Next.js docs describe the latest release; a project on 13, 14 or 15 may have different defaults and APIs.

## Version register

| Version or feature | Verified behaviour | Deployment consequence |
|---|---|---|
| Next.js 16 | Node.js 20.9+, TypeScript 5.1+, Chrome/Edge/Firefox 111+, Safari 16.4+ | Node 18 and TypeScript 4.x are not supported |
| Next.js 16 | Turbopack is default for `next dev` and `next build`; a custom webpack config fails the default build | Build pipeline must migrate or use `--webpack`; `turbopack` is top-level |
| Next.js 16 | Async Request APIs are fully async; synchronous `params`, `searchParams`, `cookies()`, `headers()` and `draftMode()` access is removed | Build fails on old synchronous access; `next typegen` provides `PageProps`/`LayoutProps`/`RouteContext` |
| Next.js 16 | `middleware` deprecated and renamed `proxy`; `proxy` is Node.js runtime only and cannot be edge | Keep `middleware` if edge runtime is required; rename flags such as `skipProxyUrlNormalize` |
| Next.js 16 | `serverRuntimeConfig` and `publicRuntimeConfig` removed | Use `process.env` and `NEXT_PUBLIC_`; use `connection()` for request-time reads |
| Next.js 16 | `cacheHandlers` stable and top-level | `'use cache'` backends are configurable without `experimental` |
| Next.js 16.2 | `adapterPath` stable and top-level | Adapter configuration no longer uses `experimental.adapterPath` |
| Next.js 16 | `next build` no longer reports `size` or `First Load JS` | Deployment size evidence must come from the artifact and real-route measurement |
| Next.js 16 | `next/image` deprecates `priority`, changes image defaults (`minimumCacheTTL` 4 h, `qualities` `[75]`, `imageSizes` without 16, local query patterns) | Self-hosted image cache and allowlists need review |
| Next.js 16 | `cacheComponents: true` replaces experimental PPR/`dynamicIO`/`useCache`; can surface uncached-data build errors | Do not treat it as a rename-only upgrade |
| Next.js 16 | `revalidateTag` requires a cacheLife profile; `updateTag` is Server Actions-only; `refresh()` refreshes the client router | Cache invalidation code and tests must be updated |
| Next.js 16 | Static export does not support Cache Components or Partial Prefetching | A static target cannot use these features |
| Next.js 15 | `fetch` and Route Handler `GET` are not cached by default; client router cache defaults changed | ISR/cache assumptions from 14 may not hold |
| Next.js 14.1.4 | `deploymentId` stabilized as a top-level option | Older versions used `experimental.deploymentId` |
| Next.js 13.4 | App Router stable; static export uses `output: "export"` | `next export` is removed; use the output mode |

## Deployment facts and their limits

- A single `next start` Node process supports all Next.js features. Additional infrastructure improves performance and multi-instance consistency but is not required for functional correctness.
- `output: "standalone"` creates `.next/standalone` and a minimal `server.js`. It does not copy `public/` or `.next/static/`; those must be copied or served from a CDN.
- Standalone output copies `.env` and `.env.production` as runtime defaults. Secrets in those files ship with the artifact.
- The default cache is per-instance memory (about 50 MB) plus disk. Multi-instance deployments need a shared handler and tag coordination for consistent invalidation.
- `cacheHandler` (singular) and `cacheHandlers` (plural) are different surfaces. The first covers server cache paths such as ISR; the second configures `'use cache'` backends.
- `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` must be a base64 AES key (16, 24 or 32 bytes) and identical across instances. A mismatch causes "Failed to find Server Action".
- `deploymentId` appends `?dpl=`, adds deployment headers and triggers a hard navigation on mismatch. It does not route requests; the host/CDN must do that.
- `deploymentId` makes the build ID constant unless `generateBuildId` is explicitly configured.
- `proxy` in Next.js 16 is Node-only. Edge middleware is not a drop-in rename; keep `middleware` if edge is required.
- Static export has no server at request time. It cannot support Server Actions, ISR, Proxy, cookies, Draft Mode, request-dependent Route Handlers or the default image loader.
- A verified adapter is open source and runs the compatibility test suite. Verification status and feature support change; check the current docs and test the required features.
- `after()` is supported with `next start` and requires graceful shutdown. The recommended drain period is 10–30 seconds; callbacks still running at the end are lost.
- Image optimisation requires `sharp` when self-hosting with the default loader. Static export needs a custom loader.
- Streaming requires the entire path to avoid buffering. nginx needs `X-Accel-Buffering: no`; load balancers, CDNs and serverless modes need explicit support.

## Citation format

Use the page title, the page's last-updated date when published, the access date and the canonical URL:

```
Next.js, *Self-hosting* (last updated 2026-12-03; checked 2026-12-07):
https://nextjs.org/docs/app/guides/self-hosting
```

For platform documentation without a published update date, use the access date. Do not cite a search snippet, a blog summary or an unverified mirror as the primary source.

## Sources

- Next.js, *Self-hosting* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- Next.js, *Deploying* (last updated 2026-08-06; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/deploying
- Next.js, *Static Exports* (last updated 2026-12-02; checked 2026-12-07): https://nextjs.org/docs/app/guides/static-exports
- Next.js, *How to upgrade to version 16* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *output* (last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/output
- Next.js, *cacheHandlers* (last updated 2026-10-14; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers
- Next.js, *deploymentId* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId
- Next.js, *adapterPath* (last updated 2026-09-29; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/adapterPath
- Next.js, *Deploying to Platforms* (last updated 2026-03-30; checked 2026-12-07): https://nextjs.org/docs/app/guides/deploying-to-platforms
- Next.js, *Environment Variables* (last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/guides/environment-variables
- Next.js, *Streaming* (last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/guides/streaming
- Next.js, *Image Component* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/image
- Next.js, *Docker standalone example* (checked 2026-12-07): https://github.com/vercel/next.js/tree/canary/examples/with-docker
- Docker, *Multi-stage builds* (checked 2026-12-07): https://docs.docker.com/build/building/multi-stage/
