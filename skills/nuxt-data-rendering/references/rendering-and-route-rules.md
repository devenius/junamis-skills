# Rendering and route rules

## Choose per route

| Requirement | Mode |
|---|---|
| Personalized, fresh HTML per request, SEO matters | Universal SSR (default) |
| Public page that changes rarely | `prerender: true` |
| Public page that changes on a schedule | `swr: <seconds>` (server cache) or `isr: <seconds>` (CDN) |
| Content that must update at deploy only | `isr: true` |
| Logged-in dashboard, no SEO need | `ssr: false` for that route |
| Whole app is an interactive tool | `ssr: false` globally |
| Fast TTFB on content-heavy pages | Experimental `ssrStreaming` |

Start from the default SSR. Change a route only with a stated freshness, cost or interactivity reason.

## Route rule reference

```ts
export default defineNuxtConfig({
  routeRules: {
    '/': { prerender: true },
    '/products/**': { swr: 3600 },
    '/blog/**': { isr: true },
    '/admin/**': { ssr: false },
    '/api/**': { cors: true },
    '/legacy': { redirect: '/new' },
    '/proxy/**': { proxy: 'https://api.example.com/**' },
    '/no-stream/**': { streaming: false },
  },
})
```

Properties observed in current docs: `redirect`, `proxy`, `ssr`, `cors`, `headers`, `swr`, `isr`, `prerender`, `noScripts`, `appMiddleware`, `appLayout`, `streaming`. Confirm each exists in the installed Nuxt version.

## Mode interactions

- `nuxt generate` (`nitro.static`) prerenders the reachable app and produces no running server. Hybrid rendering is not available there. API routes are not served from the output.
- `nuxt build --prerender` prerenders but keeps a server build.
- `ssr: false` globally still prerenders HTML shells when generated; the page content is client-rendered.
- `ssr: false` on one route removes that page from the server bundle where the rules can be resolved at build time.
- Prerendered routes need to be reachable by links or listed in `prerender.routes`/`routeRules`.
- Static hosts need `200.html`/`404.html` fallbacks for client routing; generate them or configure the host.

## Payload extraction

- Server-rendered data is serialized so hydration does not refetch.
- With payload extraction, `_payload.json` is written next to the HTML and reused on client navigation.
- For ISR/SWR, the payload is generated on first render and cached with the HTML.
- Static payloads are stale until rebuild. Say so when the data matters.
- `experimental.payloadExtraction` changes where the payload lives, not what is fetched.

## Streaming

```ts
export default defineNuxtConfig({
  experimental: {
    ssrStreaming: true,
  },
  routeRules: {
    '/checkout/**': { streaming: false },
  },
})
```

How it works:

- The shell (`<head>`, styles, preloads, entry scripts) is flushed immediately; Vue's stream renderer sends the body as boundaries resolve.
- Once flushed, the status and headers are committed. `setResponseStatus`, header writes and cookie writes after that cannot reach the client.
- Nuxt falls back to buffered rendering for bots (default bot matching, configurable with `botRegex`), prerendered routes, `ssr: false`, redirects, and routes with `cache`, `isr`, `swr`, `noScripts` or `streaming: false`.
- Errors after the shell are delivered through the payload and the client error page, not as a new HTTP status.

Before enabling on a route:

1. List every response mutation: status, headers, cookies, redirects.
2. Move decisions before the first await or keep the route buffered.
3. Test with and without the flag, with a slow data source.
4. Test bots/crawlers if SEO matters.
5. Measure TTFB; do not claim LCP improvement without measurement.

Development mode may behave differently from a production build. Verify with a built server.

## Edge-side rendering

Edge rendering is a deployment target rather than a separate mode: Nitro output runs on an edge runtime (Cloudflare, Vercel Edge, Netlify Edge). Route rules still apply. Runtime APIs and package compatibility differ; that part belongs to `nuxt-deployment`.

## Decision checklist

- [ ] Who sees this route: anonymous, authenticated, or both?
- [ ] How stale may the data be, and who accepts that?
- [ ] Does the response differ per user, tenant, locale or cookie?
- [ ] Is the host able to cache, or only the Nitro server?
- [ ] Does the first byte need to be fast, or the status/headers correct?
- [ ] Is the route reachable for prerendering?
- [ ] Is a server (API routes) required at runtime?
