# Canonicals and internationalisation

## When to load this reference

Load when deciding which URL is canonical, handling filters, tracking parameters or pagination, adding language alternates, aligning hreflang with sitemaps, or excluding private routes from search without breaking access control.

## 1. Canonical policy

Pick one URL per indexable page and make every signal agree: canonical link, sitemap entry, internal links, redirects and `og:url`.

| Question | Rule |
|---|---|
| Absolute or relative? | Emit an absolute canonical on the canonical production host. Relative paths work in Google but break when a staging host is crawled. |
| Self-reference? | Yes. The canonical page includes a canonical link to itself. |
| How many per page? | Exactly one. Two canonical links are a conflict, not a fallback. |
| Query parameters? | Canonicalise to the clean URL; drop tracking, session, sort and filter parameters unless the filtered page is intentionally indexable. |
| Trailing slash? | Follow one policy at the server and in every canonical. Do not mix `/about` and `/about/`. |
| `www` and HTTP? | Redirect to one host and scheme; canonicalise only to the final 200 URL. |
| Paginated pages? | Each indexable page self-canonicalises. Do not canonicalise page 2 to page 1; that hides the deeper items. |
| Duplicate content? | Canonicalise the duplicate to the preferred URL and keep it out of the sitemap. |
| Redirected URL? | Never canonicalise to it. Point at the redirect target. |

In Next.js:

```tsx
export const metadata: Metadata = {
  alternates: { canonical: '/products/widget' },
}
```

With `metadataBase` set, this becomes an absolute link. A page that sets `alternates.canonical` overrides an inherited canonical; a layout that sets one applies it to the whole subtree, which is usually wrong. Set it at the page level, or compute it in `generateMetadata` from the route.

## 2. Filters, search and pagination

| Surface | Recommendation |
|---|---|
| Status/sort filter that changes the result set | Canonicalise to the unfiltered URL and `noindex` the filtered view, or make the filter a real indexable landing page with its own title and self-canonical. Pick one; do not mix. |
| Site search results | `noindex, follow`; exclude from the sitemap. |
| Tracking parameters (`utm_*`, `gclid`) | Ignore for canonicalisation and never include in the sitemap. |
| Pagination | Self-canonical each page; provide `rel="prev"`/`rel="next"` metadata only if the project already uses it. Google treats these as hints. |
| Faceted combinations | Index only the combinations with unique demand and content; canonicalise or noindex the rest. |

A canonical is a hint, not a directive. If the page is also `noindex`, the two signals conflict; choose one outcome.

## 3. Language alternates

Use `alternates.languages` for translated or regional variants. Each variant lists itself and every other variant; the set is identical on every page.

```tsx
export const metadata: Metadata = {
  alternates: {
    canonical: '/de/produkte/widget',
    languages: {
      en: 'https://acme.com/en/products/widget',
      de: 'https://acme.com/de/produkte/widget',
      'x-default': 'https://acme.com/en/products/widget',
    },
  },
}
```

| Rule | Detail |
|---|---|
| Fully qualified URLs | Include scheme and host; `//acme.com` and `/de` are not valid alternates. |
| Reciprocity | If DE points to EN, EN must point back to DE. One-way annotations can be ignored. |
| Include self | The current locale is in its own alternate set. |
| `x-default` | Optional fallback for unmatched languages; commonly the global English page or a selector. |
| Language codes | ISO 639-1 language plus optional ISO 3166-1 region (`en-GB`). A region alone is invalid. |
| Canonical language | The canonical for a locale should be in that language, or the best available substitute. |
| Sitemap consistency | The sitemap lists the same alternates as the page. Do not let the two drift. |

`hreflang` does not replace translation quality or `lang` on `<html>`. Google derives language algorithmically; the annotation only tells it about variants.

## 4. Sitemaps

Generate the sitemap from the same route inventory used for metadata.

```ts
// app/sitemap.ts
import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: 'https://acme.com/products/widget', lastModified: '2026-11-20' }]
}
```

| Property | Guidance |
|---|---|
| `url` | Absolute, canonical, 200, indexable. No redirects, tracking parameters, drafts or private pages. |
| `lastModified` | Use the content's real update time. A value that changes on every request is noise; Google ignores it when it is unreliable. |
| `changeFrequency` | Optional hint; Google ignores it. Do not use it as a freshness mechanism. |
| `priority` | Optional; Google ignores it. Ordering does not raise ranking. |
| `alternates.languages` | Must match the page's hreflang cluster. |
| `images` / `videos` | Supported extensions; include only assets that belong to the URL. |

Large sites: split with `generateSitemaps`. Each generated sitemap should stay under 50,000 URLs and 50 MB uncompressed. In Next.js 16 the `id` passed to the sitemap function is a Promise:

```ts
export async function generateSitemaps() {
  return [{ id: 0 }, { id: 1 }]
}

export default async function sitemap({ id }: { id: Promise<string> }) {
  const shard = Number(await id)
  const products = await getProducts(shard * 50_000, 50_000)
  return products.map((p) => ({ url: `https://acme.com/products/${p.slug}`, lastModified: p.updatedAt }))
}
```

Use the same pattern for per-locale sitemaps. A sitemap that calls `new Date()` is a build-time value on 13–15; under Cache Components it is an unpredictable value, so use a deliberate `connection()` or `use cache` with an appropriate `cacheLife` profile if it should be prerendered. An uncached query follows the same rule.

## 5. Robots and exclusions

| Tool | Effect | Use for |
|---|---|---|
| `robots` metadata (`noindex`) | Asks crawlers not to index the page, once crawled | Thin, duplicate, private or search pages |
| `robots.txt` `Disallow` | Asks crawlers not to crawl the path | Reducing crawl of large low-value areas; not for hiding content |
| Server authentication | Prevents the response body from being served | Account, admin, draft and customer data |
| HTTP `X-Robots-Tag` | Applies a directive at the response level | Non-HTML files, or hosts where a header is easier than a page tag |
| Sitemap exclusion | Removes the discovery hint | Any URL that is not canonical and indexable |

Important distinctions:

- A disallowed URL can still appear in results without a snippet if other pages link to it. To remove a page from the index, allow crawling and serve `noindex`, or remove it at the source.
- `noindex` is not access control. A private page must be protected before metadata matters; staging and preview hosts need authentication or a noindex header on every response.

```ts
// app/robots.ts
import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/account/', '/api/'] }],
    sitemap: 'https://acme.com/sitemap.xml',
  }
}
```

Add `noindex` at the route level for account pages even when they are disallowed. Defence in depth is intentional: the rule reduces crawling, metadata covers accidental exposure, and authentication protects the data.

## 6. Checklist

- [ ] Every indexable URL has exactly one absolute, self-referencing canonical on the production host.
- [ ] Canonicals point at 200 responses, never redirects, noindex pages or tracking URLs.
- [ ] Filters, search, tracking parameters and pagination follow one documented policy.
- [ ] hreflang sets are reciprocal, include self, use valid codes and agree with sitemap alternates.
- [ ] `x-default` is set where a fallback is needed.
- [ ] The sitemap contains only canonical, indexable, 200 URLs and respects size limits.
- [ ] `lastModified` reflects content changes; `priority` and `changeFrequency` are not treated as ranking controls.
- [ ] Private routes use authorization plus noindex, and staging/preview hosts cannot be indexed.
- [ ] Robots rules, canonical policy and sitemap were checked against the same route inventory.

## Sources

- Google Search Central, "How to specify a canonical URL with rel=canonical and other methods", accessed 2026-12-07: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- Google Search Central, "Localized versions of your page", accessed 2026-12-07: https://developers.google.com/search/docs/specialty/international/localized-versions
- Google Search Central, "Sitemaps overview", accessed 2026-12-07: https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview
- Google Search Central, "Build and submit a sitemap", accessed 2026-12-07: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Google Search Central, "Robots meta tag and X-Robots-Tag specifications", accessed 2026-12-07: https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
- Next.js, "`sitemap.xml`", last updated 2026-11-26, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
- Next.js, "`robots.txt`", last updated 2026-05-01, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots
- Next.js, "`generateMetadata`" (alternates), last updated 2026-12-01, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/functions/generate-metadata
