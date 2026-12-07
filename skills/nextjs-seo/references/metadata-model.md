# Metadata model

## When to load this reference

Load when choosing between a static `metadata` export and `generateMetadata`, fixing a title or social image inherited from a layout, setting `metadataBase`, handling async route params, or removing a duplicate data fetch between metadata and the page.

## 1. Where metadata lives

Metadata exports are supported in Server Components: `layout.tsx`, `page.tsx` and, where documented, route files such as `opengraph-image`. They are not supported in a file marked `"use client"`.

| Need | Export | Location |
|---|---|---|
| Fixed title, description or social defaults | `export const metadata: Metadata` | Root or segment `layout`, or a static `page` |
| Title or description from data | `export async function generateMetadata()` | The `page` that owns the data |
| Defaults for a subtree | `metadata` in a layout | Layout |
| Favicon, icon or OG image | File convention or `ImageResponse` | The route segment |
| Page-specific social override | `openGraph.images` / `twitter.images` | `metadata` or `generateMetadata` |

A segment cannot export both `metadata` and `generateMetadata`. Pick one. Keep the page a Server Component and move the interactive UI into a client child.

```tsx
// app/blog/[slug]/page.tsx
import type { Metadata } from 'next'
import { getPost } from '@/lib/posts'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  return { title: post.title, description: post.excerpt }
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPost(slug)
  return <article>{post.body}</article>
}
```

## 2. Static versus generated

Use a static object when every visitor of that segment gets the same metadata. Use `generateMetadata` only when the result depends on route params, search params, the request, the user's locale or data.

- A static page with generated metadata that reads nothing dynamic is still resolved at build time.
- A dynamic page can stream metadata separately from the UI. Prerendered pages resolve it at build time.
- `generateMetadata` can call `redirect()` and `notFound()`; a missing record should produce a 404, not a generic title.
- `searchParams` are available only in `page` segments, not layouts.

`fetch` inside `generateMetadata` is memoized for the same request across `generateMetadata`, `generateStaticParams`, layouts, pages and Server Components. A database or SDK call is not; wrap it in React `cache` so the page and metadata share one read.

```ts
import { cache } from 'react'
export const getPost = cache(async (slug: string) => db.posts.findBySlug(slug))
```

## 3. Ordering and inheritance

Metadata resolves from the root segment to the leaf. Later segments override earlier fields; fields a leaf does not define can remain inherited.

### Title

| Form | Behavior |
|---|---|
| `title: 'About'` | Sets the title; a parent template may wrap it. |
| `title.default` | Fallback for child segments that define no title. Required when a template exists. |
| `title.template: '%s | Acme'` | Applies to **child** segments, not the segment defining it. |
| `title.absolute` | Ignores parent templates. |
| `title.template` in a page | No effect; a page is the terminating segment. |

Set the template once in the root layout and give every indexable page a unique, specific title.

### Social objects

`openGraph` and `twitter` are structured objects, not flat strings. A child segment that defines its own object can replace media inherited from a layout. To extend rather than replace, read the parent:

```tsx
export async function generateMetadata({ params }, parent: ResolvingMetadata): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  const inherited = (await parent).openGraph?.images ?? []
  return {
    title: post.title,
    openGraph: { images: [post.image, ...inherited] },
  }
}
```

Do not assume deep merging of every nested field. Verify the rendered `<head>` for a leaf route and for a route that omits the field.

### Duplicate fields

If two layouts define the same field, the nearest one wins for its subtree. If a page sets `openGraph.images` to an empty array, it suppresses the file-based image rather than inheriting it. That is useful to remove a wrong image and a common cause of "my OG image disappeared".

## 4. `metadataBase` and URL resolution

`metadataBase` is an absolute URL that lets URL fields use relative paths. Set it once in the root layout from the canonical production origin.

```tsx
export const metadata: Metadata = {
  metadataBase: new URL('https://acme.com'),
  alternates: { canonical: '/' },
  openGraph: { images: '/og-default.png' },
}
```

| Field value | Resolved with `https://acme.com` |
|---|---|
| `/` or `./` | `https://acme.com` |
| `payments`, `/payments`, `./payments` | `https://acme.com/payments` |
| `../payments` | `https://acme.com/payments` |
| `https://beta.acme.com/payments` | Unchanged; absolute values ignore the base |

Rules:

- Duplicate slashes between base and field are normalized.
- A leading slash is treated as relative to the base, not as the host root.
- Set the base explicitly. Without it, relative social images use a fallback origin and can warn; other URL fields may remain relative and resolve inconsistently.
- Use the production canonical host, not the request host. Preview deployments must not become the base for production metadata.
- When `generateMetadata` uses `'use cache'`, return serializable values; a `URL` instance is not supported, so use `metadataBase: 'https://acme.com'` or `.toString()`.

## 5. Async params and version gates

| Version | Change |
|---|---|
| Next.js 16 | `params` in `generateMetadata`, `opengraph-image`, `twitter-image`, `icon` and `apple-icon` are Promises. Image `id` is a Promise. |
| Next.js 15.5+ | `PageProps<'/route'>` and `LayoutProps<'/route'>` helpers are available through `next typegen`. |
| Next.js 15 | Request APIs became async with a compatibility window; `fetch` is not cached by default. |
| Pages Router | No Metadata API; use `next/head` and page data functions. |

Always `await params` and `await searchParams` on Next.js 16. A synchronous read that worked in 15 fails or warns.

## 6. Streaming and caching interaction

For a dynamically rendered page, metadata may be injected after the initial UI so visual content is not blocked. HTML-limited crawlers receive blocking metadata instead; the default list covers several social and search bots. `htmlLimitedBots` can extend or replace it, and `/.*/ ` disables streaming entirely.

Consequences:

- A social preview that fetches with an unusual user agent may see the page before metadata arrives. Test with that agent, not only a browser.
- Prerendered pages do not stream; metadata is in the initial HTML.
- A cached page carries the metadata resolved when it was generated. If titles or prices change, revalidation must cover the metadata read too.
- `new Date()` or an uncached query in metadata or a sitemap can force request-time generation. Check the build route table.

## 7. Checklist

- [ ] Metadata exports live in Server Components; no `"use client"` page owns them.
- [ ] Each segment has either `metadata` or `generateMetadata`, not both.
- [ ] The root sets `metadataBase`, a title template with a default, and a default social image.
- [ ] Every indexable page overrides the title and description with content-specific values.
- [ ] Social objects extend inherited images deliberately or suppress them on purpose.
- [ ] `params` and `searchParams` are awaited on Next.js 16.
- [ ] The metadata and page data reads are shared through `cache` or fetch memoization.
- [ ] The rendered head was checked on a leaf route, a route that omits social fields and a dynamic route.

## Sources

- Next.js, "Metadata and OG images", last updated 2026-08-25, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/metadata-and-og-images
- Next.js, "`generateMetadata`", last updated 2026-12-01, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/functions/generate-metadata
- Next.js, "Metadata files" file conventions, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/file-conventions/metadata
- Next.js, "`htmlLimitedBots`", last updated 2025-10-03, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/config/next-config-js/htmlLimitedBots
- Next.js, "How to upgrade to version 16", last updated 2026-12-04, accessed 2026-12-07: https://nextjs.org/docs/app/guides/upgrading/version-16
- React, "`cache`", accessed 2026-12-07: https://react.dev/reference/react/cache
