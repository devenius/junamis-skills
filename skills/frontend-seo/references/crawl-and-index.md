# Crawlability and indexing

## When to load this reference

Load when deciding what search engines may crawl, which pages may be indexed, how rendering affects discovery, or how to diagnose a page that is missing from or wrong in search results.

## Route classification first

Every SEO decision starts with a route list and one class per route.

| Question | If yes | If no |
|---|---|---|
| Should the page appear in search results? | Indexable | Noindex or private |
| Is this the preferred URL for the content? | Self-canonical, include in sitemap | Canonical to the preferred URL, exclude |
| Does it require a session or permission? | Server-side authorization, noindex where appropriate | Public |
| Is it a temporary or permanent move? | 301/308 redirect for permanent, 302/307 for temporary | Serve the page |
| Does it have unique content? | Unique metadata and canonical | Consolidate, canonicalize or remove |

Classes: public indexable, public noindex, private, duplicate, redirect, error. Generate metadata, sitemaps and robots rules from this classification. A hand-maintained sitemap drifts within weeks.

## Robots directives

| Directive | Effect | Use |
|---|---|---|
| `index` / `noindex` | Allow or suppress indexing of the page | Page-level decision |
| `follow` / `nofollow` | Follow or ignore links on the page | Usually `follow`; `nofollow` is a hint |
| `noarchive` | Do not offer a cached copy | Sensitive but public content |
| `nosnippet` | Do not show a text snippet | Legal or licensing constraints |
| `max-image-preview` | Control image preview size | Media policy |
| `max-snippet`, `max-video-preview` | Limit snippet length | Legal constraints |

- A robots meta tag applies to the page; `X-Robots-Tag` applies to non-HTML resources and can be set by header.
- Conflicting tags resolve to the most restrictive directive. Do not combine `noindex` with a canonical to another URL and expect a clear outcome.
- `noindex` must be in the initial response. A tag added by client JavaScript may never be seen.
- `nofollow` is a hint, not a guarantee.
- Do not use robots directives as access control.

## robots.txt

`robots.txt` controls crawling, not indexing. A disallowed URL can still be indexed from links, without content.

| Rule | Guidance |
|---|---|
| Location | Root of the host, exact path `/robots.txt` |
| Scope | Per host and scheme; subdomains need their own file |
| Syntax | Groups by user agent, `Allow`, `Disallow`, `Sitemap` |
| Wildcards | `*` and `$` are widely supported; verify the crawler |
| Crawl delay | Not a standard control; do not rely on it |
| Sitemap | Absolute URL, one per line |
| Staging | Block all crawling or require authentication, preferably both |

Rules:

- Do not block CSS, JavaScript or images that the rendered page needs; crawlers may render with them blocked.
- Do not use `Disallow` to hide private data. Use authentication and `noindex`.
- Test the deployed file, not a local copy; a CDN may serve a different one.
- Keep environment rules explicit: production sitemap only, staging disallowed and authenticated.

## Rendering and discovery

| Situation | Risk | Check |
|---|---|---|
| Content only after client fetch | Crawler sees a shell or default metadata | Raw HTML with a crawler user agent |
| Metadata set in a client effect | Tag may be missing or late | Initial response head |
| Links only created by JavaScript | Discovery depends on rendering | Crawl the rendered page and inspect links |
| Infinite scroll without paginated URLs | Deep content is hard to discover | Provide crawlable paginated or load-more URLs |
| Streaming response | Early shell, late content | Confirm status and final content behavior for crawlers |
| Soft 404 | 200 status with not-found content | Return a real 404/410 or redirect |

Google may render JavaScript, with delays and limitations, and other crawlers differ. Server-rendered or statically generated HTML is the safe default for indexable content. Verify the actual response rather than assuming the crawler behaves like a browser.

## Pagination and faceted navigation

- Give each page of a paginated series its own crawlable URL and self-canonical. Do not canonicalize page 2 to page 1.
- Use `rel="next"` and `rel="prev"` only as hints; they are not required and are not a substitute for crawlable links.
- Faceted filters can create combinatorial URLs. Decide which combinations are indexable, canonicalize the rest, and block crawling where it wastes budget.
- Sort and view parameters should not create duplicate indexable pages. Canonicalize to the default view or return `noindex`.
- Search-result pages are usually `noindex`; they rarely deserve indexing and can be infinite.

## Status codes and redirects

| Code | Meaning | SEO use |
|---|---|---|
| 200 | OK | Indexable or noindex content |
| 301 / 308 | Permanent redirect | Consolidate URL changes; one hop to the final URL |
| 302 / 307 | Temporary redirect | Temporary moves; keep the original URL |
| 404 | Not found | Removed content with no replacement |
| 410 | Gone | Deliberate permanent removal |
| 5xx | Server error | Crawlers retry; repeated errors damage trust |

Avoid chains and loops. Update internal links to the final URL so crawlers do not rely on redirects. A redirect map needs an owner and a rollback.

## Crawl budget

Crawl budget matters mainly for large or frequently changing sites.

- Remove or noindex low-value URLs: internal search, filters, duplicates, staging.
- Keep response times reasonable and stable; repeated 5xx or timeouts reduce crawl.
- Fix redirect chains and broken internal links.
- Use sitemaps for canonical URLs and `lastmod` derived from real changes.
- Do not block resources the rendered page needs.
- Monitor crawl stats and server logs where access exists.

## Verification

- Fetch the route with a crawler user agent and inspect status, head and links.
- Compare the raw HTML with the rendered DOM; the difference is the crawler risk.
- Fetch `robots.txt` and the sitemap from the deployed host.
- Check that staging and preview hosts are not indexable.
- Use URL inspection or coverage reports where available; record the date and result.

## Sources

- Google Search Central, *Robots meta tag specifications* (last updated 2026-03-24): https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag — accessed 2026-12-08.
- Google Search Central, *Robots.txt introduction and guide* (last updated 2025-12-10): https://developers.google.com/search/docs/crawling-indexing/robots/intro — accessed 2026-12-08.
- Google Search Central, *Understand JavaScript SEO basics* (last updated 2026-03-04): https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics — accessed 2026-12-08.
- Google Search Central, *Build and submit a sitemap* (last updated 2026-12-07): https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap — accessed 2026-12-08.
- IETF, *RFC 9309, Robots Exclusion Protocol*, September 2022: https://www.rfc-editor.org/rfc/rfc9309 — accessed 2026-12-08.
