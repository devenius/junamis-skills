# Rendering, caching and rollback

## When to load this reference

Load when deciding static versus on-demand output, setting cache headers, enabling ISR, planning a rolling deploy or defining a rollback.

## Output and prerender

```ts
// astro.config.mjs
export default defineConfig({
  output: 'static', // default
  adapter: node({ mode: 'standalone' }),
});
```

- `output: 'static'` prerenders everything by default.
- `output: 'server'` renders on demand by default; an adapter is required.
- Per route, `export const prerender = false` opts out of prerendering, or `true` opts back in under server mode.
- The mode only changes the default; it adds no capability. An adapter is what enables on-demand rendering.
- Prefer `static` until most routes genuinely need a server.

```astro
---
// src/pages/account.astro
export const prerender = false;
---
```

## Why a route is on demand

| Cause | Evidence |
|---|---|
| Explicit `prerender = false` | Route source |
| `output: 'server'` without `prerender = true` | Astro config |
| Reading cookies, headers or the request | Rendered at request time |
| Dynamic params without `getStaticPaths()` | Cannot prerender every path |

Prerender what you can. It is cheaper and cacheable.

## Cache headers

```astro
---
export const prerender = false;
Astro.response.headers.set('Cache-Control', 'public, max-age=60, s-maxage=300');
---
```

- Public, non-personalized HTML may be shared; authenticated or per-user HTML must be private or uncached.
- Hashed assets: `public, max-age=31536000, immutable`.
- HTML that points at hashed assets: revalidate (`no-cache`) so a deploy is seen promptly.
- Set headers at the page level; Astro sends headers before component rendering.
- Prefer explicit, tested policies to defaults.

## CDN and ISR

- A CDN caches by URL and headers. Vary on anything that changes the response, or never cache that response publicly.
- Vercel ISR (when enabled) caches on-demand pages after first request; it can expire by time, invalidate by token and exclude paths.
- Cache hit rate is a performance concern; cache correctness is a security concern. Treat them separately.

## Version skew

A deploy replaces hashed chunks. A browser holding old HTML may request a removed chunk and fail.

Mitigations:

- Keep previous deployments' assets available for a window.
- Serve HTML with revalidation, not long-lived caching.
- Use skew protection when the platform offers it (for example Vercel).
- Handle `vite:preloadError` by reloading once.
- Route requests to a consistent deployment at the edge.

## Sessions

- Sessions need durable storage on ephemeral or multi-instance targets.
- The Node adapter defaults to the filesystem, which is wrong for containers without a volume.
- Configure a shared driver (Redis and similar) or disable sessions if unused.

## Drain and shutdown

- Handle `SIGTERM` and allow a drain period, commonly 10–30 seconds.
- Readiness should fail when a dependency is unavailable; liveness should not kill a slow-but-working process.
- Work that must survive shutdown belongs in a queue.

## Rollback plan

Before calling a deployment complete, record:

1. **Artifact** — the previous build or image digest, retrievable.
2. **Trigger** — who decides and on what evidence (error rate, smoke failure).
3. **Data compatibility** — whether a schema or CMS change is backward compatible. If not, a rollback may lose data; prefer a forward fix.
4. **Cache** — what must be purged and how.
5. **Secrets** — whether the previous version can read the current configuration.
6. **Verification** — the same smoke paths re-run after rollback.
7. **Communication** — who is told.

Rollback is not a redeploy of old code over new data. Test the combination.

## Verification

- A static route and an on-demand route both return expected status and headers.
- Cache headers match the intended policy; two requests behave as documented.
- An invalidation or expiry path updates content.
- A simulated new deploy does not break an open browser session.
- The rollback artifact exists and was exercised in staging.
