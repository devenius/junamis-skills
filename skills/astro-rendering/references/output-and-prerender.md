# Output and prerender

The mechanics of Astro's render modes. Load this when setting `output` or a per-route `prerender` export.

## The model

Astro builds every page, route and endpoint to HTML by default. Two config values and one per-route export control the rest:

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  output: 'static',          // 'static' (default) or 'server'
  adapter: node({ mode: 'standalone' }),
});
```

```astro
---
export const prerender = false; // this route renders on demand
---
```

- `output: 'static'` (default): everything is prerendered. `prerender = false` opts a route into on-demand rendering, which requires an adapter.
- `output: 'server'`: everything is rendered on demand after an adapter is added. `prerender = true` opts a route back into static generation.
- `output: 'server'` adds no capability by itself; it only changes the default.
- `hybrid` appeared in older versions. Current documentation describes only `static` and `server`; treat an existing `hybrid` value as a migration item and follow the v5 upgrade guide.

## What an adapter enables

With an adapter installed, on-demand routes can use:

- `Astro.request` (headers, method, body),
- `Astro.cookies`,
- `Astro.response` (status, status text, headers),
- `Astro.redirect` and direct `Response` returns,
- server endpoints with any HTTP method,
- server islands, actions and sessions,
- middleware with request-scoped `locals`.

A prerendered route cannot use cookies or the request body. It can still read build-time data and render full HTML.

## Endpoints

```ts
// src/pages/api/[id].json.ts
import type { APIRoute } from 'astro';

export const prerender = false;
export const GET = (async ({ params, request }) => {
  return Response.json({ id: params.id });
}) satisfies APIRoute;
```

- Static mode: endpoints run at build time and produce files.
- Server mode (or `prerender = false`): endpoints run per request and can set status, headers and methods.
- A `GET` without a `HEAD` is used for `HEAD` with the body stripped.
- Endpoints with a file extension are reached without a trailing slash.

## Streaming

On-demand pages stream HTML by default. That improves perceived performance but has consequences:

- Response headers are sent before the body, so they can only be set in the page, not in a nested component.
- A slow `await` before markup delays that markup, not the whole document.
- Some hosts or CDNs only cache non-streamed responses. The Node adapter offers `experimentalDisableStreaming` for that case, at a performance cost.

## Cookies and responses

```astro
---
export const prerender = false;
Astro.cookies.set('theme', 'dark', { path: '/' });
Astro.response.headers.set('Cache-Control', 'private, no-store');
---
```

```astro
---
export const prerender = false;
if (!product) return new Response(null, { status: 404 });
if (!product.available) return Astro.redirect('/products', 301);
---
```

## Middleware

`src/middleware.ts` (or `src/middleware/index.ts`) exports `onRequest(context, next)`:

```ts
import { defineMiddleware, sequence } from 'astro:middleware';

const auth = defineMiddleware(async (context, next) => {
  context.locals.user = await getUser(context.cookies);
  return next();
});

export const onRequest = sequence(auth, async (context, next) => {
  return next();
});
```

- `locals` is request-scoped and available as `Astro.locals` / `context.locals`.
- `context.rewrite(...)` renders another route and re-runs middleware; `next(path)` rewrites without re-running the chain.
- Middleware runs for on-demand pages, including error pages where the adapter allows.
- Middleware is not authorization by itself; check at the data and mutation boundary too.

## Advanced routing (Astro 7)

Astro 7 enables advanced routing by default. `src/fetch.ts` (or `.js`) is a reserved filename that configures routing behavior. If a project already uses that filename for something else, rename it or set `fetchFile` (or `fetchFile: null`) in config.
