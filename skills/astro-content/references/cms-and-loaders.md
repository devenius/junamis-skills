# CMS, databases and custom loaders

## When to load this reference

Load when content comes from a CMS, database, API or other remote source, when a community loader is being evaluated, or when live collections are being considered.

## Choosing the integration shape

| Source behavior | Use | Why |
|---|---|---|
| Content changes rarely and must be processed (MDX, images) | Build-time collection with a custom loader | Persisted, fast, supports the full pipeline |
| Content changes often and must be fresh per request | Live collection | No rebuild, but needs an adapter and loses MDX/image optimization |
| Editor previews of drafts | Live collection or a preview route | Fresh data without publishing a build |
| Existing SDK with rich methods | Call the SDK directly in a page or endpoint | A loader may add little |
| Large remote dataset queried many ways | Loader into the content layer | Query APIs and caching handle scale |

Prefer build-time unless freshness is a stated requirement.

## Custom build-time loader

A loader implements `load(context)`. The context exposes the store, logging, config and helpers such as `renderMarkdown`.

```ts
// src/loaders/movies.ts
import type { Loader } from 'astro/loaders';

export function moviesLoader(endpoint: string): Loader {
  return {
    name: 'movies-loader',
    async load({ store, logger, renderMarkdown, parseData }) {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new Error(`movies: ${response.status}`);
      const { films } = await response.json();
      store.clear();
      for (const film of films) {
        const data = await parseData({ id: film.id, data: film });
        store.set({
          id: film.id,
          data,
          rendered: await renderMarkdown(film.synopsis ?? ''),
        });
      }
      logger.info(`loaded ${films.length} films`);
    },
  };
}
```

Register it like any loader:

```ts
const movies = defineCollection({
  loader: moviesLoader('https://api.example.com/movies'),
  schema: z.object({ title: z.string(), year: z.number() }),
});
```

Loader requirements:

- **Unique ids.** `store.set` keys the entry; collisions overwrite.
- **Validated data.** `parseData` applies the schema; prefer it to storing raw objects.
- **Errors are explicit.** Throw with the source and status; silent empty collections hide outages.
- **Timeouts and retries.** A build that hangs on a network call is a deployment incident.
- **Rate limits.** Batch, cache, and respect the provider's limits.
- **Secrets.** Read tokens from server env, never log them, and never put them in `data`.

## Community loaders

The Astro integrations directory lists loaders for many CMSs and data sources. Before adopting one:

1. Check the package supports the installed Astro major.
2. Review what it fetches and whether it stores secrets.
3. Pin the version and read its license.
4. Confirm it validates data rather than trusting the remote shape.
5. Record the fallback if it is abandoned.

Never copy external loader source into the project; depend on it or write your own.

## Live collections

```ts
// src/live.config.ts
import { defineLiveCollection } from 'astro:content';
import { z } from 'astro/zod';
import { storeLoader } from './loaders/store';

const products = defineLiveCollection({
  loader: storeLoader({ endpoint: process.env.STORE_URL }),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    price: z.number(),
    updatedAt: z.coerce.date(),
  }),
});

export const collections = { products };
```

```ts
// src/pages/products/[id].astro
export const prerender = false;
import { getLiveEntry } from 'astro:content';
const product = await getLiveEntry('products', Astro.params.id);
if (!product) return new Response(null, { status: 404 });
```

Constraints:

- An adapter is required.
- No MDX and no runtime image optimization.
- Every request may hit the source; cache in the loader or the page when appropriate.
- Handle loader errors and missing entries explicitly.
- Validate untrusted remote data with a schema.

## Rendering remote Markdown

Astro does not render Markdown fetched at runtime automatically. Two options:

- In a loader, call `renderMarkdown()` so the stored entry has rendered content.
- Outside a loader, build a standalone renderer with the configured processor and pass content through it.

Either way, treat remote HTML as untrusted. Sanitize or restrict allowed markup before `set:html`.

## Caching and freshness

- Build-time loaders run on each build; cache HTTP responses or the parsed result when the source is slow.
- Live loaders run per request; use HTTP caching, in-memory caches with a TTL, or route-level `Cache-Control`.
- Never cache personalized data publicly.
- Record the maximum acceptable staleness with the content owner.

## Failure handling

| Failure | Response |
|---|---|
| Source returns 5xx | Fail the build with the status, or use a documented snapshot fallback |
| Rate limited | Back off, cache, and reduce concurrency |
| Schema drift | Let validation fail loudly; update the schema deliberately |
| Secret missing | Stop and report the missing variable rather than fetching unauthenticated |
| Partial load | Do not publish a half-populated collection; validate counts |
