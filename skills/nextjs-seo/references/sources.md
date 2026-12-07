# Next.js SEO sources

## When to load this reference

Load when checking which Next.js or Google Search page supports a metadata, canonical, sitemap, robots, image or structured-data claim, or when recording dated evidence for an SEO review.

## Primary Next.js sources

| Source | Supports | Date |
|---|---|---|
| [Metadata and OG images](https://nextjs.org/docs/app/getting-started/metadata-and-og-images) | Static and generated metadata, file conventions, streaming, `htmlLimitedBots`, `ImageResponse`, `cache` deduplication | Last updated 2026-08-25 |
| [generateMetadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata) | Metadata fields, `metadataBase`, title templates, `alternates`, robots, social fields, merging and ordering | Last updated 2026-12-01 |
| [sitemap.xml](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap) | `sitemap.ts`, alternates, images and videos, `generateSitemaps`, async `id`, limits | Last updated 2026-11-26 |
| [robots.txt](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots) | Static and generated robots, per-agent rules, sitemap and host fields | Last updated 2026-05-01 |
| [opengraph-image and twitter-image](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/opengraph-image) | File precedence, generated images, size, alt, contentType, async params, catch-all limitation | Last updated 2026-11-12 |
| [ImageResponse](https://nextjs.org/docs/app/api-reference/functions/image-response) | JSX/CSS subset, fonts, dimensions and runtime behavior | Accessed 2026-12-07 |
| [htmlLimitedBots](https://nextjs.org/docs/app/api-reference/config/next-config-js/htmlLimitedBots) | Blocking versus streaming metadata, default bot list, disabling streaming | Last updated 2025-10-03 |
| [app icons](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons) | `favicon`, `icon`, `apple-icon` conventions and generated icons | Accessed 2026-12-07 |
| [Upgrade to version 16](https://nextjs.org/docs/app/guides/upgrading/version-16) | Async image params and sitemap `id`, async metadata params, proxy rename | Last updated 2026-12-04 |
| [Proxy file convention](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) | Host rewrites, headers and runtime constraints that affect canonical responses | Accessed 2026-12-07 |

## Google Search sources

| Source | Supports | Date |
|---|---|---|
| [Canonicalization](https://developers.google.com/search/docs/crawling-indexing/canonicalization) | How Google chooses a canonical and how signals combine | Accessed 2026-12-07 |
| [Specify a canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) | `rel=canonical`, redirects, sitemap signals, absolute URLs, self-reference | Accessed 2026-12-07 |
| [Localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions) | `hreflang`, reciprocity, `x-default`, valid language/region codes, sitemap alternates | Accessed 2026-12-07 |
| [Sitemaps overview](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview) | Purpose, discovery and canonical signals | Accessed 2026-12-07 |
| [Build a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) | Format, limits, `lastmod`, canonical URLs and submission | Accessed 2026-12-07 |
| [Robots meta tag](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag) | `noindex`, `follow`, `X-Robots-Tag` and directive behavior | Accessed 2026-12-07 |
| [Structured data intro](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data) | JSON-LD, required properties, policy and validation | Accessed 2026-12-07 |
| [Product structured data](https://developers.google.com/search/docs/appearance/structured-data/product) | Product and Offer fields and eligibility | Accessed 2026-12-07 |
| [Googlebot](https://developers.google.com/search/docs/crawling-indexing/googlebot) | Crawler identification and verification | Accessed 2026-12-07 |

## Version statements used in this skill

- Next.js 16 makes `params` in `generateMetadata`, `opengraph-image`, `twitter-image`, `icon` and `apple-icon` Promises, and the image `id` a Promise.
- Next.js 16 passes the sitemap `id` from `generateSitemaps` as `Promise<string>`; `await` it before arithmetic or URL building.
- Next.js streams metadata on dynamically rendered pages and disables streaming for HTML-limited bots. `htmlLimitedBots` was introduced in 15.2 and overrides the default list; `/.*/ ` disables streaming completely.
- `metadataBase` resolves relative URL fields for the current segment and below; absolute values ignore it.
- Next.js 16 renames the `middleware` convention to `proxy`, which runs on Node.js only. Edge middleware still requires `middleware`; do not rename across runtimes without checking.
- `sitemap.ts` and `robots.ts` are cached special Route Handlers unless they use request-time APIs, dynamic config or uncached data.
- Pages Router projects use `next/head` and `_document`, not `metadata` or `generateMetadata`.

## How to use sources

1. Read the installed `next` version and its metadata files before applying a claim.
2. Prefer the version-matched documentation bundled with the installed release when the project pins a major; the live site documents the latest.
3. Treat a rich-results pass as eligibility, not a ranking promise.
4. Do not cite a Google guidance page as a guarantee that Google will choose the declared canonical.
5. When documentation and observed crawler output disagree, report both and use the tested response as the constraint.

## Related authorities

- Rendering and streaming: `nextjs-rendering`.
- Route tree and locale URL structure: `nextjs-architecture`.
- Cache and revalidation of metadata and sitemaps: `nextjs-caching`.
- Environment hosts and preview indexing: `nextjs-deployment`.
- General search strategy and content: `frontend-seo` (planned).
- Locale routing and translation: `frontend-internationalization` (planned).
- Injection-safe HTML and scripts: `security` / `security-web-security` (planned).

## Maintenance note

Re-check this file when Next.js changes the Metadata API, image file conventions, sitemap/robots behavior or streaming bot handling, and when Google changes canonical, hreflang, sitemap or structured-data guidance. Record the installed version and access date with the claim.
