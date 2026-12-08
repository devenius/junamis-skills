# Prerendering, cache and CDN behavior

## When to load this reference

Load when deciding which routes are static, which are cached at the server or CDN, why a page is stale after deploy, or what a static host will actually serve.

## Route rules

Route rules in `nuxt.config.ts` (or `defineRouteRules` in a page with `experimental.inlineRouteRules`) decide per route how the server responds:

```ts
export default defineNuxtConfig({
  routeRules: {
    '/': { prerender: true },
    '/products/**': { swr: 3600 },
    '/blog/**': { isr: true },
    '/admin/**': { ssr: false },
    '/api/**': { cors: true },
    '/old-page': { redirect: '/new-page' },
  },
})
```

| Rule | Effect |
|---|---|
| `prerender: true` | Render at build time and ship as a static asset |
| `swr: number \| true` | Cache the server/reverse-proxy response for the TTL, then serve stale while regenerating |
| `isr: number \| true` | Like `swr`, and also add the response to the CDN cache on platforms that support it (documented for Netlify and Vercel) |
| `ssr: false` | Render the HTML only in the browser for that region |
| `cors` | Add CORS headers |
| `headers` | Add specific response headers |
| `redirect` / `proxy` | Server-side redirect or proxy |
| `noScripts` | Disable Nuxt scripts and resource hints |

Route rules are **not** a security measure. `redirect` and `proxy` can be applied before server middleware, and the hosting platform may implement them without reaching your server. Never protect an authorized endpoint with a route rule.

## Prerendering

Two ways:

- **Crawl-based:** `nuxt generate` (or `nuxt build --prerender`, or `nitro.static: true`) starts the app, renders `/` and every non-dynamic page in `pages/`, follows `<a href>` links, and repeats until no new links appear. Pages not linked from a discoverable page are not found.
- **Selective:** `prerender.routes` and `prerender.ignore` in `nuxt.config`, or per-route `prerender` rules. `crawlLinks` can be combined with an explicit route list for `sitemap.xml` or `robots.txt`.

```ts
export default defineNuxtConfig({
  prerender: { routes: ['/user/1', '/user/2'], ignore: ['/dynamic'] },
  routeRules: { '/rss.xml': { prerender: true } },
})
```

Builder-specific options such as concurrency and `failOnError` live under `nitro.prerender`. `prerenderRoutes()` at runtime and the `prerender:routes` / `prerender:generate` hooks add or skip routes during the build.

Consequences:

- A fully prerendered deployment has **no server endpoints**. If the app needs API routes, use `nuxt build` with selective prerender.
- Prerendered HTML is fixed until the next build. Per-user content must not be prerendered.
- A route that fails to prerender fails the build (or is reported); fix the data dependency rather than ignoring it.

## Payload extraction

Nuxt serializes `useAsyncData`/`useFetch` results and `useState` into a payload. With payload extraction it also writes `_payload.json` next to the HTML:

- Prerendered routes: payload written at build time.
- `swr`/`isr` routes: payload written when the route is first rendered.
- Client navigation fetches the payload instead of re-running the fetch.

The option is `experimental.payloadExtraction`: `true` (default), `'client'` (inline on first load, extracted for navigation; the default with `compatibilityVersion: 5`) or `false`. It is forced off when `ssr: false`.

Operational effects:

- On a static site, navigated pages can show build-time data until the next rebuild.
- A CDN must cache and invalidate `_payload.json` together with the HTML, or navigation serves data that does not match the page.
- Payloads use `devalue`; custom classes need reducers/revivers to survive.

## Static fallbacks

Static builds produce `200.html` (SPA fallback) and `404.html` (not-found fallback) alongside prerendered pages. Configure the host to serve them for unmatched paths. `nuxt generate` and `nuxt build --prerender` write them; a hybrid build with route rules needs explicit rules if you want them. `experimental.prerenderErrorPages` renders `error.vue` into `404.html` instead of an empty shell.

## CDN caching

- Cache only what is safe to share. Authenticated responses need `Cache-Control: no-store` or a private key that includes identity.
- Respect `Vary` (for example `Origin` or `Accept-Encoding`) and do not let a CDN ignore it.
- `swr`/`isr` responses carry cache headers; confirm what the CDN actually stores with a response header trace, not by assumption.
- A deploy does not automatically purge every CDN. Know the invalidation mechanism, and version asset URLs (Nuxt hashes chunks) so old HTML does not request removed chunks.
- Chunk-loading errors after a deploy are usually stale HTML pointing at old hashed files; Nuxt has a chunk-error reload path, but the cache policy is still the root fix.
- Disable CDN features that rewrite HTML or inject scripts. Nuxt documents Cloudflare Rocket Loader and Email Address Obfuscation as causes of re-rendering or hydration problems.
- Compression, Brotli and minification are normally safe; test after changing them.

## SEO consequences

- Canonical URLs, `robots.txt` and sitemaps must use the production origin (`runtimeConfig.public.siteUrl` or the configured base URL).
- Prerendered pages must not capture staging URLs or user-specific data.
- A `200.html` fallback served for missing paths returns 200 for what should be a 404; choose per host whether `404.html` is the fallback.
- Client-only routes are not indexed as reliably as server-rendered HTML.

## Diagnosing staleness

1. Identify the layer: HTML file, CDN, server `swr`/`isr` cache, payload file, or client router cache.
2. Compare `curl -I` headers from the origin and through the CDN.
3. Check whether `_payload.json` matches the HTML.
4. Check the served build id or asset hashes against the deployed artifact.
5. Purge only the narrow path, then re-test with a cache-busting query and without it.

## Checklist

- [ ] Each route has an explicit rendering/caching intent.
- [ ] Prerendered routes contain no per-user data and no server-only assumptions.
- [ ] A static target is not expected to serve API routes.
- [ ] Authenticated responses are never in a shared cache.
- [ ] Payload files are invalidated with their HTML.
- [ ] CDN transforms that break Nuxt are disabled.
- [ ] Fallback files are configured on the host.
- [ ] Canonical and sitemap URLs use the production origin.
