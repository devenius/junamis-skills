---
name: nextjs-seo
description: "Use when a Next.js route must expose correct search and share signals: per-route titles and descriptions, metadataBase and canonical URLs, language alternates, robots directives, sitemaps, Open Graph images or JSON-LD. Owns the Next.js implementation of metadata and crawl signals, including streaming metadata and crawler verification; keyword strategy, route architecture, rendering strategy and image performance belong to sibling skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js SEO

## Purpose and activation

Own how an App Router route declares metadata and discoverability signals: which metadata export runs, how titles and social fields inherit, how relative URLs resolve, which canonical and alternate links a page emits, what `robots.ts` and `sitemap.ts` publish, how OG images are produced, and whether a crawler receives the tags in the initial response.

The outcome is an indexable route inventory, one canonical per indexable URL, metadata rendered on the server, sitemaps and robots that agree with it, and evidence from a crawler's view rather than a browser's hydrated DOM.

Activate when:

- pages share a generic title or description, or a parent layout overwrites a child's intent;
- canonical, hreflang or sitemap URLs disagree, or point at redirects;
- per-product or per-post metadata and OG images must scale to thousands of routes;
- private, draft or account pages appear in search results;
- link previews show a missing, late or wrong image;
- structured data must be added without creating an injection sink;
- preview or staging deployments are being crawled.

The task resolves here when the question is **which metadata and crawl signals a Next.js route emits**. General keyword, content or internal-linking strategy is `frontend-seo` (planned).

## When not to use

- Rendering mode, static versus dynamic, or why a page is not prerendered: `nextjs-rendering`.
- Route tree, locale segment layout and URL structure: `nextjs-architecture`.
- Cache freshness, revalidation or why metadata is stale: `nextjs-caching`.
- Image generation latency, bundle cost or Core Web Vitals after correctness: `nextjs-performance`.
- Environment host configuration and deployment indexing policy: `nextjs-deployment`.
- Keyword research, content briefs, information architecture or link building: `frontend-seo` (planned); this skill only implements the tags.
- Authenticated surfaces that crawlers cannot reach: fix access first; metadata is not the problem.
- A page that is blank because rendering throws: debugging or `nextjs-rendering`.

## Project discovery

Read the installed version and the actual metadata files. Do not infer the router from the folder name alone.

| Area | Evidence to collect |
|---|---|
| Router and version | `next/package.json`, App Router versus Pages Router, `app/` metadata files, `pages/_document`, `next/head` usage. |
| Existing metadata | Root layout title template, `metadataBase`, static exports, `generateMetadata`, file-based icons and OG images. |
| Canonical host | Production origin, `www` policy, HTTPS, trailing-slash policy, redirect map and proxy/middleware rewrites. |
| Route inventory | Public pages, dynamic routes, filters, pagination, search pages, drafts, account/admin pages, redirects and 404s. |
| Internationalisation | Locale routing, default locale, `hreflang` values, `x-default`, translated slugs and per-locale sitemaps. |
| Crawl files | `robots.ts`/`robots.txt`, `sitemap.ts`/`sitemap.xml`, `generateSitemaps`, host and environment rules. |
| Rendering and caching | Which routes are prerendered, dynamic or streamed; whether metadata blocks or streams; cache lifetime. |
| Environments | Staging, preview and production hosts; authentication on previews; where indexing must be disabled. |
| Verification | Ability to fetch raw HTML with a crawler user agent, validate sitemap XML, inspect `<head>`, run rich-results and social previews. |

### Version gates

| Installed | Consequence |
|---|---|
| Next.js 16 | `params` in `generateMetadata`, `opengraph-image`, `twitter-image`, `icon` and `apple-icon` are Promises; image `id` is a Promise; `sitemap` `id` from `generateSitemaps` is `Promise<string>`. Await all of them. |
| Next.js 15.2+ | `htmlLimitedBots` controls which user agents receive blocking metadata instead of streamed metadata. |
| Next.js 15 | `fetch` is not cached by default; do not assume a metadata fetch is shared with the page unless it is memoized. |
| Next.js 14/15 | Metadata exports and the Metadata API exist; check when a file convention or field was added before using it. |
| Pages Router | No `metadata` or `generateMetadata` exports. Use `next/head`, `_document` and page data functions; client-only rendering can lose tags for crawlers. |

## Workflow

1. **Discover and inventory.** Complete the table above. Classify every route as public/indexable, public/noindex, private, duplicate or redirect. This inventory drives metadata, canonicals, sitemap entries and robots rules.
2. **Set site defaults once.** In the root layout set the site name, a title template with a default, a description, `metadataBase` from the canonical host and a default social image. Read `references/metadata-model.md`.
3. **Implement per route.** Use a static `metadata` export for fixed content and `generateMetadata` for data-dependent routes. Await `params`; use a shared cached fetch so metadata and page do not query twice.
4. **Resolve canonicals and alternates.** Pick one canonical URL per indexable page, self-reference it, and keep hreflang clusters reciprocal and consistent with the sitemap. Read `references/canonicals-and-i18n.md`.
5. **Publish crawl files.** Generate `robots.ts` and `sitemap.ts` from the same route inventory. Include only canonical, indexable URLs; shard large sets; exclude private and filtered URLs.
6. **Add social and structured data.** Choose OG image strategy, dimensions, alt text and caching. Add JSON-LD only with safe serialization. Read `references/social-and-structured-data.md`.
7. **Handle streaming and environments.** Confirm whether dynamic metadata streams, which bots receive blocking metadata, and that staging/preview hosts cannot be indexed.
8. **Verify as a crawler.** Fetch raw HTML with a crawler user agent, inspect the status and `<head>`, validate the sitemap, run a rich-results check and a social preview on a production-like host. Read `references/verification.md`.

### Route classification

| Class | Metadata | Robots | Sitemap |
|---|---|---|---|
| Public indexable | Unique title, description, self-canonical, social image | `index, follow` | Include the canonical URL |
| Public noindex (thank-you, filtered) | Accurate title; canonical only if it has an indexable parent | `noindex, follow` | Exclude |
| Private (account, admin, draft) | Noindex plus auth; never rely on metadata alone | `noindex, nofollow` and server access control | Exclude |
| Duplicate | Canonical to the preferred URL | Follow canonical | Exclude the duplicate |
| Redirect | No page metadata; permanent redirect | Not applicable | Exclude, list only the target |
| Error / empty | 404 or 410 where appropriate | Noindex by status | Exclude |

## Correctness, security, performance and operations

**Metadata is server-only.** `metadata` and `generateMetadata` are supported in Server Components. A Client Component file silently loses them. Keep the page a Server Component and move interactive parts into child client files.

**Ordering and inheritance.** Metadata resolves from the root segment to the leaf. A child title uses the nearest `title.template` from a parent; the template does not apply to the segment that defines it, and a page's own `title.template` has no effect. `title.absolute` bypasses the template. A child `openGraph`/`twitter` object can replace inherited media, so extend `parent.openGraph.images` deliberately when a page defines its own social object. Test the rendered head, not the source object.

**One canonical.** Every indexable page emits one absolute canonical that returns 200, uses the canonical host and scheme, and is the URL listed in the sitemap. Do not canonicalise to a redirect, a noindexed URL or a URL with tracking parameters. Do not emit two canonical links. Prefer server-rendered metadata; if JavaScript must add it, Google's guidance is to leave it out of the HTML entirely rather than emit conflicting versions.

**Indexing is not access control.** `noindex` and `Disallow` are crawl hints, not authentication. Private data must be protected by server-side authorization before the response body exists. Use `noindex` for pages that should not appear in results, and `Disallow` to reduce crawling; a disallowed URL can still be indexed without content. Do not use robots.txt to canonicalise.

**Structured data is a script sink.** Serialize JSON-LD with `JSON.stringify` and escape `<` (for example `replace(/</g, '\\u003c')`) before injecting it. Never interpolate raw user HTML into a `<script>` tag. Validate the schema type against the visible content; do not mark up claims the page does not show.

**Streaming metadata.** For dynamic pages, Next.js streams metadata separately and injects it once `generateMetadata` resolves. Streaming is disabled for HTML-limited bots, including default entries such as Twitterbot, Slackbot, Bingbot and several Google crawlers. `htmlLimitedBots` overrides that list; `htmlLimitedBots: /.*/` disables streaming entirely. Prerendered pages resolve metadata at build time. If a preview service sees missing tags, verify the bot list and the raw response before redesigning the page.

**Social images.** Static files and generated `ImageResponse` both support per-segment precedence. Use 1200×630 by default, `alt`, correct `contentType`, and fonts loaded explicitly. `ImageResponse` supports flexbox and a subset of CSS; grid and advanced layout do not work. Generated images are statically optimized unless they read request data or uncached data; that changes cache behavior and cost.

**Deduplication and caching.** Wrap a shared data read in React `cache` so `generateMetadata` and the page share one query per request. Metadata participates in prerendering and caching: a stale cached page carries stale metadata. A sitemap that calls `new Date()` or uncached data becomes dynamic; under Cache Components, opt into `use cache` and a `cacheLife` profile if it should be prerendered.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Metadata missing in production | The export lives in a Client Component or an unsupported file. Move it to a Server Component `page`/`layout`; check for both `metadata` and `generateMetadata` in one segment. |
| Generic title everywhere | The root template is not applied or every page inherits the default. Set `title.default` with `template`, give each page its own title, and verify the leaf. |
| Duplicate or conflicting canonical | A layout and page both emit one, or a proxy rewrites the URL. Emit the canonical at one level; use absolute URLs; check the raw head. |
| Canonical points at a redirect | The canonical host or slug policy changed. Canonicalise to the final 200 URL and update internal links and sitemap entries. |
| Private page indexed | `noindex` is absent, applied only after hydration, or the page is reachable without auth. Add server-side metadata and authorization; request removal if already indexed. |
| Sitemap contains junk | Filters, pagination, drafts or redirects were included. Generate from the classified inventory and exclude non-canonical URLs. |
| Stale sitemap | `lastModified` is hard-coded or never regenerated. Derive it from content updates and verify the route is static or revalidated as intended. |
| OG image broken or generic | Wrong dimensions, unsupported CSS, missing font, or page `openGraph.images` overriding the file. Inspect the meta tag and fetch the image URL directly. |
| Preview shows no tags | Streaming reached an HTML-limited bot, or the bot is not in the default list. Test the raw response with the bot user agent; adjust `htmlLimitedBots` only with evidence. |
| Double database query | `generateMetadata` and the page fetch separately. Wrap the read in React `cache` and confirm one query. |
| Staging indexed | Preview hosts are public and lack `noindex` or auth. Add environment-specific robots and access control; do not copy production canonicals to staging. |
| JSON-LD injection | User content is interpolated into a script. Escape `<`, serialize safely, validate the type, and add a test with a malicious bio containing `</script>`. |
| Blocked or unverified | Report the unknown canonical host, locale policy, auth boundary or crawler access. State the smallest decision needed instead of guessing. |

## Verification and completion criteria

Use the project's commands and record **passed**, **failed** or **not run**.

```bash
pnpm build
pnpm start          # production-like host
curl -sS -A "Googlebot" https://<host>/<route> | head -n 80
curl -sS https://<host>/sitemap.xml
curl -sS https://<host>/robots.txt
```

Add task-specific evidence:

- raw HTML for one indexable route, one noindex route and one dynamic route, fetched with a crawler user agent;
- exactly one canonical, the expected title/description, and OG/Twitter tags in the initial response;
- sitemap XML that parses, contains only 200 canonical URLs, and respects the 50,000-URL/50 MB limit per file;
- `robots.txt` rules that agree with the route classification and reference the sitemap;
- a rich-results test for each JSON-LD type and a social preview card for a representative page;
- a preview/staging fetch proving the environment is not indexable;
- a duplicate-query check showing `generateMetadata` and the page share the cached read.

Complete when:

- every route has a classification, a canonical decision and a metadata source;
- `metadataBase`, title template, canonical host, locale alternates and sitemap entries agree;
- metadata is rendered by Server Components and visible in raw HTML for indexable routes;
- private routes are protected by authorization and excluded from indexing and sitemaps;
- OG images meet dimensions, content type and alt requirements, and generation cost is understood;
- JSON-LD is safely serialized and matches visible content;
- staging and preview hosts cannot be indexed;
- the checks above ran, and unverified assumptions and residual rendering/caching work are reported.

## Related first-party skills

Load on demand; none is mandatory. If a named sibling is absent, apply this skill's method and record the gap.

- `nextjs` — family context, version discovery and child selection.
- `nextjs-rendering` — owns whether metadata streams or blocks, and how the route is rendered.
- `nextjs-architecture` — owns route tree, locale segments and URL structure.
- `nextjs-caching` — owns metadata staleness when pages and sitemaps are cached.
- `nextjs-performance` — owns image and route performance after correctness.
- `nextjs-deployment` — owns environment-specific indexing and canonical hosts.
- `nextjs-testing` — owns crawler-view and metadata regression tests.
- `frontend-seo` (planned) — canonical home for general SEO practice; this skill maps it to Next.js.
- `frontend-internationalization` (planned) — locale routing and content negotiation.
- `security-web-security` (planned) and `security` — injection, XSS and response security.
- `react` — Server Components, Suspense and `cache`; `react-rendering` for streaming behavior.

## External recommendations

None. Metadata behavior is framework-defined; this capability records no optional external skill. Do not load or bundle a third-party Next.js SEO skill. First-party fallback is this skill, its references and the installed version's official documentation.

## Sources

- Next.js, "Metadata and OG images" (last updated 2026-08-25). Accessed 2026-12-07.
- Next.js, "`generateMetadata`" (2026-12-01) and "Metadata files". Accessed 2026-12-07.
- Next.js, "`sitemap.xml`" (2026-11-26), "`robots.txt`" (2026-05-01) and "`opengraph-image`" (2026-11-12). Accessed 2026-12-07.
- Next.js, "`htmlLimitedBots`" (2025-10-03) and "How to upgrade to version 16" (2026-12-04). Accessed 2026-12-07.
- Google Search Central, "How to specify a canonical URL", "Localized versions of your page", "Sitemaps overview" and "Structured data". Accessed 2026-12-07.
- MDN, "`<link>`", "`<meta>`" and "`<script>`". Accessed 2026-12-07.
- The project's installed `next` version and its metadata files are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Metadata model](references/metadata-model.md) | Choosing `metadata` versus `generateMetadata`, fixing inheritance or title templates, setting `metadataBase`, or deduplicating the data fetch |
| [Canonicals and i18n](references/canonicals-and-i18n.md) | Deciding a canonical, handling filters and pagination, building reciprocal hreflang, or aligning locales with the sitemap |
| [Social and structured data](references/social-and-structured-data.md) | Designing OG/Twitter images, checking `ImageResponse` constraints, or adding safely serialized JSON-LD |
| [Verification](references/verification.md) | Auditing raw HTML, status codes, canonicals, sitemap and robots, rich results or staging indexability |
| [Sources](references/sources.md) | Checking the exact Next.js or Google Search page and date behind a metadata claim |
