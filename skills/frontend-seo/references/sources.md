# Frontend SEO sources

## When to load this reference

Load when checking a crawl, canonical, structured-data or internationalization claim, recording a search-engine document date, or deciding whether a framework-specific API belongs here or in `nextjs-seo`.

## Search engine documentation

| Source | Supports | Last updated |
|---|---|---|
| [Canonicalization](https://developers.google.com/search/docs/crawling-indexing/canonicalization) | How Google consolidates duplicate URLs | 2026-08-20 |
| [Robots meta tag specifications](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag) | `noindex`, `nofollow`, preview directives | 2026-03-24 |
| [Robots.txt introduction](https://developers.google.com/search/docs/crawling-indexing/robots/intro) | Crawling rules and scope | 2025-12-10 |
| [Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) | Format, limits, canonical URLs | 2026-12-07 |
| [Localized versions of your pages](https://developers.google.com/search/docs/specialty/international/localized-versions) | `hreflang`, reciprocity, `x-default` | 2026-09-21 |
| [Intro to structured data](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data) | JSON-LD, eligibility, policy | 2025-12-10 |
| [JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) | Rendering and crawl limitations | 2026-03-04 |
| [Influencing title links](https://developers.google.com/search/docs/appearance/title-link) | Titles and rewriting behavior | 2025-12-10 |

## Standards and vocabulary

| Source | Supports | Status |
|---|---|---|
| [Schema.org 30.1](https://schema.org/version/latest/) | Types, properties and release version | Development release, checked 2026-12-08 |
| [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309) | Robots Exclusion Protocol | IETF, September 2022 |
| [Declaring language in HTML](https://www.w3.org/International/questions/qa-html-language-declarations) | `lang`, locale and direction | Living document |
| [HTML Living Standard](https://html.spec.whatwg.org/) | `link`, `meta`, document semantics | Living standard |
| [URL Living Standard](https://url.spec.whatwg.org/) | Absolute URL and canonical form | Living standard |
| [RFC 3986](https://www.rfc-editor.org/rfc/rfc3986) | URI syntax and normalization | IETF, January 2005 |

All pages accessed 2026-12-08.

## Framework-specific sources

| Source | Use |
|---|---|
| Installed framework documentation | Metadata API, rendering mode, sitemap and robots generation |
| [Next.js metadata and OG images](https://nextjs.org/docs/app/getting-started/metadata-and-og-images) | Defer to `nextjs-seo` for Next.js implementation |
| CDN or host documentation | Redirects, headers, cache and preview deployment rules |

## Version statements used in this skill

- Google assesses Core Web Vitals and indexing through its own systems; there is no guaranteed recrawl or ranking timeline.
- Google may render JavaScript with delays and limitations; other crawlers differ. Indexable content should be present in the initial HTML unless crawler rendering is explicitly verified.
- A single sitemap is limited to 50,000 URLs or 50 MB uncompressed; larger sets need a sitemap index.
- `hreflang` clusters must be reciprocal and include a self-reference; `x-default` is optional but recommended for global selectors.
- Canonical is a hint. Redirects, internal links, sitemaps and content quality carry the consolidation.
- React 19.3.1 is an authoring orientation point, not an installed version. Framework metadata behavior must be checked against the app's actual version.

## How to use sources

1. Prefer the deployed response and crawler evidence over documentation claims about a specific site.
2. Use Google Search Central for Google behavior; use Schema.org for vocabulary; use W3C and IETF for URL, language and robots semantics.
3. Record the access date for living documents and the update date for dated pages.
4. Do not promise indexing, ranking, rich results or recrawl timing.
5. When documentation and observed output disagree, report both and gate advice on the observed response.

## Related authorities

- Next.js metadata implementation: `nextjs-seo`.
- Rendering and caching: `nextjs-rendering`, `nextjs-caching`.
- Locale routing and translated content: `frontend-internationalization`.
- Internal links and breadcrumbs: `frontend-navigation`.
- Page performance and rendering cost: `frontend-performance`.
- Metadata as an injection sink: `security-web-security`.
- Test strategy for crawler-view checks: `testing`.

## Sources

All external pages linked in this reference were opened on 2026-12-08. The Date column above records the publisher's last-updated date where provided.
