# Astro adapters and targets

## When to load this reference

Load when choosing a deployment target, adding an adapter, deciding Node standalone versus middleware, or configuring platform options.

## Static first

Astro prerenders every route by default. If the site needs no on-demand route, cookies, actions, sessions, server islands or runtime secrets, you do not need an adapter at all. Build with `astro build` and deploy `dist/` to any static host.

Add an adapter only when a server feature is required. Some adapters are also useful for platform image services even on static sites.

## Adapter comparison (checked 2026-12-08)

| Target | Package | Version | Peer | Best for | Watch out for |
|---|---|---|---|---|---|
| Node standalone | `@astrojs/node` | 11.1.15 | `astro ^7.2.1` | Containers, VMs, self-hosting | You own TLS, proxy, scaling, cache and shutdown |
| Node middleware | `@astrojs/node` | 11.1.15 | `astro ^7.2.1` | Embedding in Express/Fastify | You must serve `dist/client/` and fallback routes |
| Vercel | `@astrojs/vercel` | 12.0.0 | `astro ^7.0.0` | Vercel hosting, ISR, Vercel image service | Platform options and edge middleware are opt-in |
| Netlify | `@astrojs/netlify` | 8.2.14 | `astro ^7.0.0` | Netlify hosting | Verify current function and image behavior in its docs |
| Cloudflare | `@astrojs/cloudflare` | 14.4.10 | `astro ^7.4.0`, `wrangler ^4.125.0` | Workers/Pages and edge | Runtime bindings replace `process.env` in places |

Install with `astro add <name>` or manually, then configure in `astro.config.*`.

## Node adapter

```ts
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  adapter: node({ mode: 'standalone' }),
});
```

Options:

- `mode: 'standalone' | 'middleware'` — standalone starts a server when the entry runs; middleware exports `handler()`.
- `staticHeaders` (default `false`) — serve headers for prerendered pages from the `Response` when Astro provides them (for example CSP).
- `experimentalDisableStreaming` (default `false`) — disable HTML streaming. Only for hosts that cannot cache streamed HTML.
- `bodySizeLimit` (default 1 GB) — maximum request body; `0` or `Infinity` disables it.

Standalone:

```bash
node ./dist/server/entry.mjs
HOST=0.0.0.0 PORT=4321 node ./dist/server/entry.mjs
SERVER_KEY_PATH=./key.pem SERVER_CERT_PATH=./cert.pem node ./dist/server/entry.mjs
```

The standalone server serves `dist/client/` and sets immutable caching for hashed `_astro/` assets. It does not load `.env` files for you at runtime; supply environment variables through the process, your container or a secret manager.

Middleware:

```js
import express from 'express';
import { handler as ssrHandler } from './dist/server/entry.mjs';

const app = express();
app.use(express.static('dist/client/'));
app.use(ssrHandler);
app.listen(8080);
```

The handler writes the response. Pass `next` to fall through to your server for unmatched routes; without it Astro renders the custom 404. A fourth argument becomes `Astro.locals`.

## Vercel adapter

```ts
import vercel from '@astrojs/vercel';
export default defineConfig({ adapter: vercel() });
```

Deploy with `astro build` then `vercel deploy --prebuilt`, or connect the repository.

Options include:

- `webAnalytics` — inject Vercel analytics (legacy versions) or use the Vercel component.
- `imagesConfig` / `imageService` / `devImageService` (default `sharp`) — platform image optimization.
- `isr` — incremental static regeneration: `true` or `{ expiration, bypassToken, exclude }`.
- `includeFiles` / `excludeFiles` — force files in or out of the serverless bundle.
- `maxDuration` — function timeout.
- `skewProtection` — keep clients on the deployment that served their HTML (paid plans).
- `staticHeaders` — write headers for prerendered pages into `vercel.json`.
- `middlewareMode: 'edge'` — run Astro middleware as an edge function in front of the cache.

ISR details:

- By default the deployment lifetime is the cache lifetime and `Cache-Control` is ignored.
- `expiration` (seconds) enables time-based revalidation and honors cache directives.
- `bypassToken` enables on-demand invalidation via the `x-prerender-revalidate` header and draft mode via the `__prerender_bypass` cookie.
- `exclude` keeps paths out of the cache; regular expressions are supported in newer versions.
- Middleware bundled into the ISR function runs only on a miss or regeneration; `middlewareMode: 'edge'` makes it run on every request.
- ISR requests do not include search params, similar to static request objects.

Sessions on Vercel need an external driver (for example Redis) because functions are ephemeral.

## Netlify and Cloudflare

- Netlify: install `@astrojs/netlify`; consult its documentation for the current function, image CDN and caching options. It supports both static and on-demand output.
- Cloudflare: install `@astrojs/cloudflare` plus a compatible `wrangler`. Bindings and runtime APIs differ from Node; read environment values through the Cloudflare runtime rather than assuming `process.env`.
- Both platforms change options between majors; do not carry Vercel-specific assumptions across.

## Choosing a mode

| Requirement | Prefer |
|---|---|
| Fully static marketing site | No adapter |
| Long-lived Node server, full filesystem | Node standalone |
| Existing Express/Fastify app | Node middleware |
| Serverless with platform image/ISR | Vercel, Netlify |
| Edge runtime and platform bindings | Cloudflare |
| Multi-instance sessions | Adapter plus a shared session driver |

## Verification

- The adapter appears in `astro.config.*` and in the lockfile.
- `astro build` produces the expected `dist/` layout.
- One on-demand route returns 200 on the target.
- Hashed assets carry immutable caching; HTML does not.
- The runtime environment variable mechanism is confirmed.
