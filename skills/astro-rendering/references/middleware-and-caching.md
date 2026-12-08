# Middleware and caching

Request interception and response caching in Astro. Load this when writing middleware or designing a cache.

## Middleware

Create `src/middleware.ts` (or `src/middleware/index.ts`) and export `onRequest` (not a default export):

```ts
import { defineMiddleware, sequence } from 'astro:middleware';

const timing = defineMiddleware(async (context, next) => {
  const start = performance.now();
  const response = await next();
  console.log(context.url.pathname, performance.now() - start);
  return response;
});

const auth = defineMiddleware(async (context, next) => {
  const session = await readSession(context.cookies);
  context.locals.session = session ?? null;
  if (!session && context.url.pathname.startsWith('/account')) {
    return context.redirect('/login');
  }
  return next();
});

export const onRequest = sequence(timing, auth);
```

Notes:

- Type `locals` by extending `App.Locals` in `src/env.d.ts`.
- `locals` lives for one request and cannot be overwritten at runtime.
- `context.rewrite(new Request('/login', ...))` re-enters rendering and middleware; `next('/login')` rewrites in place without re-running the chain.
- Middleware can run for 404 and 500 responses, depending on the adapter.
- Keep the middleware focused: authentication, locale, headers and coarse routing. Fine-grained authorization belongs with the data.

## Cache headers

For on-demand responses, set headers at the page or endpoint level:

```astro
---
export const prerender = false;
Astro.response.headers.set('Cache-Control', 'private, max-age=0, must-revalidate');
---
```

A shared, cacheable response must not vary by user without a key. If in doubt, use `private` or `no-store` for personalized content.

## Astro 7 route caching

Astro 7 adds a provider-agnostic cache API.

```js
// astro.config.mjs
import { defineConfig, memoryCache } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  adapter: node({ mode: 'standalone' }),
  cache: { provider: memoryCache() },
  routeRules: {
    '/blog/[...slug]': { maxAge: 300, swr: 60 },
    '/products/[...slug]': { maxAge: 3600, tags: ['products'] },
  },
});
```

```astro
---
export const prerender = false;
Astro.cache.set({ maxAge: 120, swr: 60, tags: ['home'] });
---
```

API surface:

- `cache.enabled` — true only in production with a provider.
- `cache.set({ maxAge, swr, tags, etag, lastModified })` or `cache.set(false)` to opt out.
- `cache.options` — the accumulated options.
- `cache.invalidate({ tags })` or `({ path })`.
- `context.cache` in endpoints and middleware.

Merge behavior within a request: scalars last-write-wins; `lastModified` keeps the newest; tags accumulate.

Provider options:

- `memoryCache()` — built in, per instance.
- Adapter CDN providers (experimental): Netlify, Vercel and Cloudflare map directives to platform headers and purge APIs.
- A custom provider for other runtimes.

## Designing a cache

1. **Classify the response.** Public and identical for all → shareable. Varies by user/tenant/locale → private or keyed. Sensitive → `no-store`.
2. **Name the key inputs.** URL alone is not enough when identity, locale or experiment changes the HTML.
3. **Set a lifetime from evidence.** `maxAge` from how stale the data may be, `swr` for background refresh, not from a guess.
4. **Tag for invalidation.** Tag by domain entity (`products`), then invalidate on mutation.
5. **Test two identities.** Same user twice (hit), two users (no cross-serve).
6. **Test invalidation.** Mutate, invalidate, re-request.
7. **Remember dev mode does not cache.** Use build and preview.

## Common mistakes

- Caching a personalized page because the layout looks shared.
- Adding a cache provider but never verifying the headers or a hit.
- Setting headers inside a layout or component.
- Trusting `swr` to hide an authorization bug: stale content still must not cross users.
- Forgetting that static routes are already cached by the platform; the cache API is for on-demand responses.
