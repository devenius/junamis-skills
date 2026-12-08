# Frontend SEO failure modes

## When to load this reference

Load when a page is missing from search, ranks for the wrong URL, shows the wrong snippet, or a crawl file and page signal disagree.

## Diagnosis by symptom

| Symptom | Likely cause | Confirm | Recovery |
|---|---|---|---|
| Page not indexed | Blocked by robots, noindex, auth or crawl error | Fetch with crawler user agent; inspect status and directives | Remove the block, return 200, resubmit the canonical URL |
| Wrong URL indexed | Duplicate variants, missing canonical, redirect chains | Search the site for the variant and inspect canonicals | Consolidate with redirects and a self-canonical |
| Title replaced or generic | Template inheritance, duplicate titles, vague wording | Raw head for several routes | Unique, descriptive titles; fix the template |
| Description is page text | Meta description missing or duplicated | Inspect the initial response | Write a distinct description per page |
| Snippet shows stale content | Cached page, stale metadata or CDN | Compare response headers and cache state | Revalidate, purge, fix the cache policy |
| Only the homepage indexes | Navigation or links are client-only | Crawl the rendered page and inspect links | Server-render links or provide crawlable URLs |
| JavaScript route missing | Metadata or content requires rendering | Compare raw HTML with rendered DOM | Server-render critical content and tags |
| Images not in search | Lazy loading, blocked resources, missing alt | Inspect image markup and robots rules | Load critical images eagerly; allow crawling |
| Preview image missing | Relative URL, blocked crawler, wrong type | Fetch the image URL and inspect tags | Absolute stable URL, correct type and size |
| Rich result ineligible | Missing required properties or mismatch with visible content | Run the rich-results validator | Fix the type, required fields and visible content |
| Locale cluster ignored | Non-reciprocal `hreflang` or redirects | Check every alternate and its return links | Full reciprocal cluster with self-reference |
| Wrong locale served | `x-default` or negotiation error | Fetch each locale with a crawler user agent | Fix `x-default`, URL model and redirects |
| Staging appears in search | Public preview host without protection | Fetch the staging URL | Authenticate and noindex; request removal |
| Traffic drop after launch | Redirect map, canonical host or robots change | Compare before/after crawl files and headers | Roll back the change, fix the map, resubmit |
| Sitemap rejected | Too large, invalid XML or non-canonical URLs | Parse the file; check limits | Split at 50,000 URLs or 50 MB uncompressed; include only 200 canonical URLs |
| Crawl budget wasted | Filters, search pages and duplicates | Crawl stats or server logs | Noindex or canonicalize low-value URLs; fix redirect chains |

## Soft 404 and empty states

A page that returns 200 with "not found" content is a soft 404. It wastes crawl and can replace a useful result.

- Return 404 when the resource does not exist.
- Return 410 for deliberate permanent removal.
- Do not return 200 with an empty shell for a missing product, article or user.
- An empty search result page is usually `noindex`, not a 404.
- Keep the page useful: related content and a clear next step.

## Conflicting signals

| Combination | Problem | Resolution |
|---|---|---|
| `noindex` plus canonical to another page | Ambiguous consolidation | Choose one intent |
| `Disallow` plus `noindex` | Crawler cannot see the noindex | Allow crawling if `noindex` is the goal |
| Canonical to a redirect | Preferred URL is not final | Canonicalize to the final 200 URL |
| Two canonicals | Layout and page both emit one | Emit at one level only |
| `hreflang` to a noindex page | Alternate is not eligible | Point to indexable canonical URLs |
| Sitemap lists noindex URLs | Contradictory inventory | Exclude them from the sitemap |
| Canonical host differs from sitemap host | Split signals | Align host, scheme and trailing slash |
| Social `og:url` differs from canonical | Preview and search disagree | Use the canonical URL |

## Launch and migration

1. Inventory old URLs and map each to one final destination.
2. Use permanent redirects, one hop, no chains.
3. Update internal links, canonicals, sitemaps and `hreflang`.
4. Keep the old host or paths resolving for as long as the redirect policy requires.
5. Verify the new host with a crawler user agent before announcing.
6. Watch coverage and crawl errors after release; keep the redirect map versioned.
7. Do not combine a migration with a redesign or a domain change unless the risk is accepted and staged.

A migration is a high-risk change. Roll back the redirect map if the new URLs are wrong; do not "fix" it with canonicals alone.

## Reporting

State:

- the route, locale and environment checked;
- the raw status and directives observed;
- whether the check used a crawler user agent or a browser;
- the sitemap and robots state;
- what was not verified, such as Search Console access or recrawl timing.

Indexing is controlled by search engines. Never promise a ranking, a rich result or a recrawl date. Never claim a page is indexed because it returns 200.

## Sources

- Google Search Central, *Canonicalization* (last updated 2026-08-20): https://developers.google.com/search/docs/crawling-indexing/canonicalization — accessed 2026-12-08.
- Google Search Central, *Robots meta tag specifications* (last updated 2026-03-24): https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag — accessed 2026-12-08.
- Google Search Central, *Understand JavaScript SEO basics* (last updated 2026-03-04): https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics — accessed 2026-12-08.
- Google Search Central, *Build and submit a sitemap* (last updated 2026-12-07): https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap — accessed 2026-12-08.
- Google Search Central, *Localized versions of your pages* (last updated 2026-09-21): https://developers.google.com/search/docs/specialty/international/localized-versions — accessed 2026-12-08.
