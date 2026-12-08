# Caching and ISR

Load when content is stale or inconsistent, when you need to know which cache layer served a response, or when revalidation must be scoped correctly.

## Layers, in request order

1. **CDN cache**: responses stored across regions. Controlled by `Cache-Control` headers or framework caching. A hit returns without invoking the function.
2. **ISR cache**: prerendered pages in durable storage in one function region. On a CDN miss the ISR cache is checked before the function runs.
3. **Runtime cache**: data fetched inside functions, when the framework or code opts in (for example Next.js `fetch` with `force-cache`).
4. **Image cache**: optimized images after transformation.

Purging one layer does not purge the others.

## ISR behavior

- Pattern: stale-while-revalidate. Visitors get cached content; regeneration happens in the background.
- Triggers: time-based interval or on-demand (API call, tag, path).
- Storage: per deployment. A new deployment starts a fresh ISR cache and does not reuse the previous one. Rollback can still serve the older deployment's generated content.
- Expiry: entries unaccessed for 31 days may be removed.
- Consistency: on revalidation Vercel updates HTML and data payloads together and pushes to all regions within about 300 ms.
- Failure: if regeneration fails (network error, non-cacheable status, server error), Vercel keeps serving stale content with a short retry TTL (about 30 seconds).
- Request collapsing: concurrent misses for one path become one function invocation per region.
- Region: the ISR cache uses the project's default function region.

## Revalidation scope

| Method | Applies to |
|---|---|
| Tag-based (`revalidateTag`, `revalidatePath` in the App Router) | Every domain and deployment in the same project and environment |
| `res.revalidate` (Pages Router) | The domain and deployment that triggered it; not subdomains or other deployments |
| `x-prerender-revalidate` header | The domain and deployment that received it |

Choose tag-based revalidation when all surfaces must agree; choose path-based when only the triggering surface should change.

## Framework enablement (examples)

- Next.js App Router: export `revalidate` from a route segment.
- Next.js Pages Router: return `revalidate` from `getStaticProps`.
- SvelteKit: `config` with an `isr` property.
- Nuxt: `routeRules` with `isr`.
- Astro: server output configured with ISR.
- Build Output API: prerender functions.

## Diagnosing stale or inconsistent content

1. Inspect response headers (`x-vercel-cache`, `cache-control`, age) to see which layer served it.
2. Decide whether the content is static, ISR, runtime-cached or dynamically rendered.
3. Check the revalidation trigger and its scope.
4. Check whether a new deployment reset the ISR cache.
5. Purge CDN or revalidate ISR deliberately, one at a time, and observe the effect.

## Cost

ISR incurs function invocations for regeneration, ISR writes for persisted content, ISR reads on CDN misses, and fast origin transfer. A high ISR read/write rate can cost more than static output; prefer static or longer revalidation windows where content permits.
