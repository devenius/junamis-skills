# Rendering and deployment

How Astro decides what is prerendered and what runs on demand, and how the adapter and cache turn that decision into real behavior. Load this when comparing static, on-demand or hybrid shapes.

## Two output modes

Astro documents two values for `output`:

- `static` (default) — every page, route and endpoint is prerendered at build time.
- `server` — after an adapter is installed, every route is rendered on demand by default.

The per-route export overrides the default in either direction:

```astro
---
// Opt a single route into on-demand rendering in static mode
export const prerender = false;
---
```

```astro
---
// Opt a single route out of on-demand rendering in server mode
export const prerender = true;
---
```

Older projects may still say `output: 'hybrid'`. Current documentation does not describe it as a mode; treat it as a migration question and consult the v5 upgrade guide rather than assuming its behavior.

### Choosing a mode

| Signal | Prefer |
|---|---|
| Marketing, docs, blog, mostly shared HTML | `static`, with server islands for the few dynamic pieces |
| Per-user pages, cookies, sessions, frequent mutations | `server`, with `prerender = true` on genuinely static routes |
| Mixed site | `static` plus per-route `prerender = false`, or `server` plus per-route `prerender = true` |

Start with `static` unless most routes truly need a server. `server` changes the default, not the capabilities available.

## What on-demand rendering unlocks

With an adapter, on-demand routes get the full request context:

- `Astro.request` (`Request`, headers, method, body),
- `Astro.cookies`,
- `Astro.response` (status, status text, headers),
- `Astro.redirect`,
- returning a `Response` directly,
- server endpoints with any HTTP method,
- server islands, actions and sessions.

Response headers can only be set at the **page level**, not inside components or layouts: by the time a component runs, headers are already sent. HTML streaming sends the document as it renders, so a slow data fetch can still block the chunk that needs it.

## Adapters

An adapter emits the server entry that runs the project on a specific runtime. Official adapters at authoring time:

| Adapter | Runtime | Notes |
|---|---|---|
| `@astrojs/node` | Node.js | `mode: 'standalone'` or `'middleware'`; `bodySizeLimit`, `staticHeaders`, `experimentalDisableStreaming` |
| `@astrojs/vercel` | Vercel | Serverless/edge output; experimental CDN cache provider |
| `@astrojs/netlify` | Netlify | Functions/edge output; experimental CDN cache provider |
| `@astrojs/cloudflare` | Cloudflare Workers | Requires `wrangler`; experimental Workers cache provider |

Adding an adapter is also useful on an otherwise static site: Netlify's image CDN, and server islands anywhere, need one. Adapter options vary; read the adapter's own documentation rather than inventing options.

## Caching

Astro 7 route caching maps HTTP semantics and tag/path invalidation onto a cache provider:

```astro
---
export const prerender = false;
Astro.cache.set({ maxAge: 120, swr: 60, tags: ['home'] });
---
```

- Requires a cache provider (`memoryCache()` or an adapter CDN provider).
- Config-level `routeRules` apply to groups of routes, and per-route calls merge with them.
- In dev mode the API exists but does nothing; test caching with a build and preview.
- A shared cache entry must never mix users or tenants. Key by everything that changes the response and exclude or opt out personalized routes.

Static routes need no cache API: the platform serves the built files. Use the cache API for on-demand responses you deliberately share.

## Deployment checklist

1. Record `output`, adapter and its version, and every `prerender` override.
2. Confirm the target runtime's Node/Workers version satisfies the engine range.
3. Confirm environment variables and secrets are available at build **and** runtime; the adapter does not load them for you.
4. Check that static assets and the server bundle reach the host, and that the server entry is the documented one.
5. Smoke-test on the real target: a static page, an on-demand page, a server island, an endpoint and an authorization-negative request.
6. Record rollback (previous build, DNS or platform rollback) before changing production.
