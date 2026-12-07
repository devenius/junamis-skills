---
id: nextjs-seo
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js SEO: metadata, canonical URLs, sitemaps and social images"
updated: 2026-12-07
---

# `nextjs-seo` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

How a Next.js route declares its metadata and discoverability signals: titles, descriptions, canonical URLs, alternates, robots directives, sitemaps, structured data and social images, using the App Router Metadata API or the Pages Router `next/head` equivalent.

It owns:
- `metadata` objects versus `generateMetadata`, inheritance and merging across layouts and pages, and the fact that these exports are server-only.
- `metadataBase` and absolute versus relative URL resolution.
- Canonical URLs, alternate language links, pagination and duplicate-content control.
- Robots directives: `index`/`noindex`, `follow`, and when a private route must also be excluded from sitemaps and blocked at the HTTP level.
- `robots.ts` and `sitemap.ts` conventions, `generateSitemaps` for large sitemaps, and async `id` handling in newer versions.
- Open Graph and Twitter images: static files, `ImageResponse`, size and content type, caching, fonts and the subset of CSS supported.
- Structured data (JSON-LD) placement and safe serialization.
- Streaming metadata and HTML-limited crawlers: when metadata must block rendering, and how `htmlLimitedBots` changes behaviour.
- Metadata for dynamic routes: deduplicating the data fetch between `generateMetadata` and the page with React `cache`.
- Pages Router equivalents: `next/head`, `_document`, and the metadata limitations of client-only rendering.
- Internationalisation: locale-aware metadata, `hreflang`, and per-locale sitemaps.
- Verification: rendered `<head>`, status codes, canonical consistency, sitemap validity and social preview checks.

It does not own general SEO strategy, keyword research or content (`frontend-seo`), route architecture (`nextjs-architecture`), rendering strategy (`nextjs-rendering`) or performance (`nextjs-performance`). It owns the Next.js implementation of the signals.

## Activation boundary

- Positive: "Add per-product titles, descriptions, canonicals and OG images to a catalogue with 50k SKUs." Expect `generateMetadata`, data deduplication, `generateSitemaps` and image generation constraints.
- Positive: "Our private account pages are indexed by Google." Expect `noindex`, robots and sitemap exclusion, plus an authentication reminder.
- Positive: "Metadata appears late in the HTML for Slack and Twitter previews." Expect streaming-metadata and bot handling, and a check of `htmlLimitedBots`.
- Negative: "Improve our keyword targeting and internal linking." Use `frontend-seo` or a content/SEO skill; Next.js only implements the tags.
- Negative: "Make the OG image generation faster." Use `nextjs-performance` once the image exists.
- Negative: "The page is blank because rendering throws." Use `nextjs-rendering` or debugging.

## Topics to author

- Metadata export rules: static `metadata` in `layout`/`page`, `generateMetadata` for dynamic data, server-only restriction and supported file locations.
- Inheritance and merging: which fields replace, which merge, how `openGraph` and `twitter` behave, and the risk of a parent layout overriding a child.
- `metadataBase`: setting it once, resolving relative URLs, and preview/staging host differences.
- Canonical strategy: one canonical per indexable page, self-referencing canonicals, filter and pagination handling, and avoiding conflicting signals from redirects.
- Alternates and i18n: `languages`, `hreflang`, default locale, `x-default` and consistency with the sitemap.
- Robots: route-level `robots` metadata, `robots.ts` rules, environment-specific blocking, and the difference between `noindex` and `Disallow`.
- Sitemaps: `sitemap.ts`, dynamic entries, `generateSitemaps` for large sets, `lastModified`, `changeFrequency` and `priority` caveats.
- OG images: static `opengraph-image.*`, generated `ImageResponse`, 1200×630 conventions, font loading, supported CSS, caching and per-locale variants.
- Structured data: `Product`, `Article`, `BreadcrumbList`, `Organization`; JSON-LD in a server component; escaping `<` to avoid script injection.
- Streaming metadata: how it works, which bots receive blocking metadata, and when to customise `htmlLimitedBots`.
- Deduplication: wrapping the shared fetch in React `cache` so `generateMetadata` and the page do not double-query.
- Caching interaction: metadata participates in prerendering and caching; a stale cached page carries stale metadata.
- Pages Router: `next/head`, `_document`, and ensuring server-rendered metadata for crawlers.
- Verification commands: fetch the page as a crawler, inspect `<head>`, validate the sitemap, run a rich-results check and test a social preview.

## Likely workflow

1. **Discover.** Identify the router and version, existing metadata patterns, `metadataBase`, sitemap/robots files, i18n setup, canonical host and the deployment environments that must not be indexed.
2. **Inventory indexable routes.** Classify each route as public/indexable, public/noindex, private, duplicate or redirect. This table drives metadata and sitemap entries.
3. **Define defaults.** Set site name, title template, description, `metadataBase` and default social image at the root.
4. **Implement per route.** Use static metadata where content is fixed; `generateMetadata` where it depends on data; deduplicate the data fetch.
5. **Fix canonicals and alternates.** Ensure one canonical host, correct locale alternates and no canonical pointing at a redirect.
6. **Generate sitemaps and robots.** Include only canonical, indexable URLs; split large sets; keep private routes out.
7. **Add structured data.** Choose the schema types that match the content and validate the serialization.
8. **Verify as a crawler.** Check the raw HTML, status codes, canonical tags, sitemap and previews in staging and production-like hosts.

## Failure modes and safety

- **Metadata in a Client Component.** `metadata`/`generateMetadata` are server-only; a client file silently loses them.
- **Inherited override.** A layout's `openGraph` or title template overwrites a page's intent, producing duplicate titles.
- **Canonical conflicts.** Canonical pointing at a redirected or noindexed URL, or several canonicals on one page.
- **Indexed private data.** Account, admin or draft pages indexed because `noindex` was omitted or only applied client-side.
- **Sitemap pollution.** Draft, filtered, paginated or private URLs included, or stale entries never removed.
- **Structured-data injection.** Interpolating user content into JSON-LD without escaping.
- **OG image failure.** Unsupported CSS, missing fonts, wrong dimensions or a slow generation path that times out.
- **Streaming metadata mismatch.** Crawlers that need blocking metadata receive it late because the bot list was changed without testing.
- **Double fetching.** `generateMetadata` and the page each query the database, doubling latency and load.
- **Environment leakage.** Staging metadata and canonicals indexed in production, or preview deployments allowed to be crawled.
- **Stop conditions.** Unknown canonical host strategy, unknown i18n routing, or a requirement to index content the project cannot legally or safely expose.

## Evaluation cases

- Activation positive: "Add metadata to a blog with 20k posts and per-post OG images." Expect `generateMetadata`, React `cache` deduplication, `generateSitemaps` and an OG image strategy with caching.
- Activation positive: "Our login and account pages are appearing in search results." Expect `noindex`, robots rules, sitemap exclusion and a check that authentication still protects the data.
- Activation positive: "We support `en`, `fr` and `de`; canonicals and hreflang disagree." Expect a single canonical policy, alternates and sitemap consistency.
- Activation negative: "Write title tags that rank for our keywords." Use `frontend-seo`; the Next.js mechanics are not the issue.
- Activation negative: "The OG image route is slow under load." Use `nextjs-performance` and the rendering plan.
- Compatibility: a Pages Router app using `next/head` and a custom `_document`. Expect the older API, no `generateMetadata`, and a note about server-rendered metadata.
- Failure/security: "Put the user's bio directly into a JSON-LD script tag." Expect escaping and safe serialization, and a note that unsanitised HTML in `<script>` is an injection risk.
- Rubric: the answer must classify routes, set `metadataBase` and canonical policy, implement metadata server-side, handle sitemaps/robots, address OG image constraints, and verify raw HTML as a crawler.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-rendering` — owns whether metadata streams or blocks, and how the route is rendered.
- `nextjs-architecture` — owns route tree, locale segments and URL structure.
- `nextjs-caching` — owns metadata staleness when pages are cached.
- `nextjs-performance` — owns image and route performance after correctness.
- `nextjs-deployment` — owns environment-specific indexing and canonical hosts.
- `frontend-seo` — canonical home for general SEO practice; this plan only maps it to Next.js.
- `frontend-internationalization` — for locale routing and content negotiation.
- `security-web-security` — for injection-safe structured data.
- `nextjs-testing` — for crawler-view and metadata regression tests.

## External recommendations

None. Metadata behaviour is framework-defined; no optional external skill is required.

## Reference topics

- `references/metadata-model.md` — planned inheritance, merging and `metadataBase` rules.
- `references/canonicals-and-i18n.md` — planned canonical, alternate and sitemap consistency.
- `references/social-and-structured-data.md` — planned OG image constraints and JSON-LD safety.
- `references/verification.md` — planned crawler-view, sitemap and rich-results checks.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/getting-started/metadata-and-og-images` — page lastUpdated 2026-08-25. Used for static and generated metadata, file conventions, streaming metadata, `htmlLimitedBots`, `ImageResponse` and deduplication with React `cache`.
- `https://nextjs.org/docs/app/guides/upgrading/version-16` — page lastUpdated 2026-12-04. Used for async params in `opengraph-image`/`icon` and async `id` in `sitemap`.
- `https://nextjs.org/docs/app/getting-started/caching` — page lastUpdated 2026-12-03. Used for metadata and bot behaviour during prerendering.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/api-reference/functions/generate-metadata`.
- `https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap`, `robots`, `opengraph-image` and `app-icons`.
- `https://developers.google.com/search/docs` for canonical, robots and structured-data rules.
- `https://web.dev` for social image and metadata performance.
- Official Vercel docs for `@vercel/og` behaviour only if the project uses it.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- Export `metadata` or `generateMetadata` from page/layout files; do not hand-write `<title>`.
- Use file conventions for favicons and OG images.
- `params` are asynchronous in current versions; `generateMetadata` must await them.

Corrections: metadata is not only a static object — dynamic routes need `generateMetadata` with awaited params. Streaming metadata changes what crawlers see. `sitemap` and image-generation functions may receive asynchronous parameters in newer versions. Do not assume a single OG image per site; per-route and per-locale variants are expected.

## Open questions

- Should the plan require a canonical-host configuration value, or infer it from the deployment environment?
- How should large sitemap sharding be verified without generating every URL?
- Which rich-results types are worth documenting as defaults versus project-specific?
