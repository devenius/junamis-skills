---
name: frontend-seo
description: "Make a web frontend crawlable, indexable and shareable: classify routes, choose a rendering strategy, emit correct titles, descriptions, canonicals and robots directives, publish sitemaps, serialize structured data safely, and align hreflang with the actual URL model. Use for crawlability, metadata, canonicalization, sitemaps, robots or international SEO. Does not own keyword or content strategy, framework-specific metadata APIs or backend rendering."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend SEO

## Purpose and activation

Outcome: a classified route inventory, one canonical URL per indexable page, metadata and structured data that describe what users actually see, sitemaps and robots rules generated from the same inventory, and crawler-view evidence rather than the hydrated DOM.

Activate when:

- Pages share a generic title, description or social image.
- Canonical, `hreflang`, sitemap or internal-link URLs disagree.
- A client-rendered route is not indexed or is indexed with the wrong content.
- Private, filtered, paginated, draft or duplicate pages appear in search results.
- Link previews are missing, late or wrong.
- Structured data is requested for products, articles, events, breadcrumbs or organisations.
- A site adds locales, changes domain or moves from one URL structure to another.
- A release needs a crawl and indexability check before launch.

This capability owns general web SEO practice implemented in the frontend. Keyword research, editorial planning and link acquisition belong to content and marketing owners. Work read-only by default: inspect and propose; the user changes redirects, DNS, headers, build configuration and deploys.

## When not to use

- The app is Next.js and the question is which metadata API, file convention or streaming behavior applies: use `nextjs-seo`. It maps this practice to Next.js.
- Rendering mode, caching or revalidation is the primary question: use `nextjs-rendering`, `nextjs-caching` or the detected framework's rendering skill.
- Keyword research, content briefs, editorial calendar or link building: content and marketing owners; this skill implements signals, not strategy.
- Paid search, bid management or ad landing-page policy: advertising owner.
- The page requires authentication or server-side authorization: fix access first; metadata cannot expose a private page safely.
- Analytics, consent or tag instrumentation is the question: use `observability` or the consent owner.
- The task is a site-wide information architecture redesign: use `frontend-architecture` or the product owner.
- The site is a native app with no public web pages.

## Project discovery

Read the actual implementation and the deployed response. Do not infer the rendering model from the repository structure alone.

| Area | Evidence to collect |
|---|---|
| Framework and version | Framework and major, router, rendering model, metadata mechanism. React 19.3.1 is an orientation point, not an installed claim. |
| Rendering | Static, server-rendered, streaming, client-rendered, incremental or hybrid; which route uses which; where the HTML is produced. |
| Route inventory | Public pages, dynamic routes, filters, search, pagination, tags, drafts, account and admin pages, redirects, 404 and 410. |
| Canonical host | Production origin, HTTPS, `www` policy, trailing slash, case, redirect map, proxy or edge rewrites. |
| Metadata | Title template, description source, social image, `robots` directives, canonical implementation, duplication across layouts. |
| Content source | CMS, database, translations and user-generated content; whether metadata is data-driven or hard-coded. |
| Internationalisation | Locale routing, default locale, translated slugs, `hreflang` values, `x-default`, per-locale sitemaps. |
| Crawl files | `robots.txt`, sitemap index and children, generation method, last modification, submission state. |
| Access | Search Console or equivalent, crawl stats, coverage reports, robots.txt fetch, URL inspection, server logs. |
| Environments | Production, staging, preview and branch deploys; authentication; where indexing must be disabled. |
| Constraints | Legal, regulated content, redirect ownership, CDN behavior, release freeze. |

State unknown items. A canonical host or locale policy that the user has not decided is a blocker for URL changes, not something to guess.

## Workflow

1. **Classify every route.** Public indexable, public noindex, private, duplicate, redirect or error. This inventory drives metadata, canonicals, sitemaps and robots.
2. **Choose rendering for the content.** Prefer server-rendered or statically generated HTML for indexable content. Client rendering can be indexed but adds dependence on crawler rendering; verify the raw response and do not assume parity.
3. **Set site defaults once.** Site name, title template, default description, canonical origin, default social image and organisation identity. Avoid a template that makes every title identical.
4. **Implement per-route metadata.** Unique title and description that match visible content; one canonical; explicit robots directive where the default is wrong; social title, description and image.
5. **Resolve canonicalization.** Choose one URL per indexable page, self-reference it, and make internal links, redirects, sitemaps and `hreflang` agree. Canonical is a hint; redirects and link hygiene carry the real signal.
6. **Add structured data.** Use JSON-LD that matches visible content and eligible schema types. Serialize safely and validate. Do not mark up claims the page does not show.
7. **Publish crawl files.** Generate `robots.txt` and sitemaps from the classified inventory. Include only canonical, indexable, 200-status URLs. Shard large sitemaps and reference them from an index.
8. **Handle internationalization.** Give each locale a distinct crawlable URL, keep `hreflang` clusters reciprocal, include `x-default` where appropriate, and align sitemap alternates with the page tags.
9. **Protect non-production and private surfaces.** Authentication for private data, `noindex` for pages that must not appear, and environment-specific robots or access control for staging and previews.
10. **Verify as a crawler.** Fetch raw HTML with a crawler user agent, inspect status and head, validate sitemap XML, run rich-results and social preview checks, and confirm staging is not indexable.

### Route classification

| Class | Metadata | Robots | Sitemap | Access |
|---|---|---|---|---|
| Public indexable | Unique title, description, self-canonical, social image | `index, follow` | Include canonical URL | Public |
| Public noindex | Accurate title; canonical only to an indexable parent if appropriate | `noindex, follow` | Exclude | Public |
| Private | Noindex where appropriate | `noindex, nofollow` | Exclude | Server-side authorization |
| Duplicate | Canonical to preferred URL | Follow canonical | Exclude duplicate | Public |
| Redirect | No page metadata | Not applicable | Exclude; keep the target | Permanent redirect |
| Error or empty | Status reflects the condition | Noindex by status | Exclude | Appropriate status |

### Rendering and SEO

| Strategy | Crawl signal | Risk |
|---|---|---|
| Static generation | Full HTML at build or revalidation | Stale content, stale metadata |
| Server rendering | Full HTML per request | Origin latency, cache rules |
| Streaming SSR | Early shell, later content | Metadata and status constraints; late content |
| Client rendering | Shell plus JavaScript | Reliance on crawler rendering, delayed or missing tags |
| Hybrid or islands | HTML for core content | Inconsistent metadata across boundaries |

Google may render JavaScript, with delays and limitations, and other crawlers vary. Treat client-rendered indexable content as a risk to verify, not a default.

## Correctness, security, performance and operations

**Correctness.** Metadata must describe the visible page, not a nearby page or the site default. One canonical per page. Status codes must be real: a soft 404 is a page that returns 200 with not-found content. Do not emit conflicting `noindex` and canonical signals. Keep titles and descriptions within what search engines display, but do not truncate meaning to hit a character count.

**Security.** Metadata and structured data are output sinks. Escape text, serialize JSON-LD with `<` escaped (for example `\u003c`), and never interpolate raw user HTML into a `<script>` tag. `noindex` and `Disallow` are not access control; private pages need server-side authorization. Do not leak internal URLs, draft content, personal data or tokens into metadata, sitemaps or canonicals.

**Performance.** Crawlers and users share the same page weight. Large client bundles delay rendering and can delay discovery of links. Images in social cards should be stable and reasonably sized. Sitemaps and metadata generation must not add a second uncached data query per request. Measure with `frontend-performance` when crawl rendering or LCP is the concern.

**Operations.** Generate crawl files from the same route source as the app, so they do not drift. Record the canonical host and redirect policy as owned configuration. Correlate traffic and coverage changes with releases, domain changes and CDN rules. Keep a rollback for redirect maps, `hreflang` and sitemap changes. Verify the deployed response at the edge, not only the source.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Generic or duplicate titles | Search results show the site name for every page | Fix the template, give each route a unique title, verify the leaf |
| Two canonicals | Conflicting signals, unstable indexing | Emit one canonical at one level; remove duplicates; inspect raw head |
| Canonical points at a redirect | Preferred URL is not the final 200 URL | Canonicalize to the final URL and update links and sitemap |
| Client-only metadata | Crawler sees an empty or default head | Render metadata on the server or use the framework's server metadata path |
| `noindex` after hydration | Tag arrives too late or not at all | Emit it in the initial response |
| Disallow used for privacy | A disallowed URL is still indexed without content | Use `noindex` and server authorization; remove the URL if needed |
| Sitemap contains junk | Filters, drafts, redirects or 404s listed | Generate from the classified inventory; exclude non-canonical URLs |
| Sitemap too large | Submission rejected or partially processed | Split at the documented limits and use a sitemap index |
| Stale `lastmod` | Crawlers ignore the signal | Derive it from real content changes |
| `hreflang` not reciprocal | Wrong locale served or cluster ignored | Make every alternate list the full cluster, including itself |
| Wrong `x-default` | Users are sent to an unintended locale | Point it at the global selector or default locale deliberately |
| Staging indexed | Preview host appears in results | Add authentication or noindex at the environment level; request removal |
| Structured data mismatch | Rich result ineligible or manual action risk | Mark up only visible content and eligible types |
| JSON-LD injection | A `</script>` payload breaks out | Escape `<` and serialize with a JSON encoder; add a hostile-content test |
| Redirect chains or loops | Crawl budget waste and lost signals | Collapse to a single permanent redirect per URL |
| Unverified launch | No raw-response or sitemap evidence | Report the gap; do not claim indexability |

## Verification and completion criteria

Use the project's commands and record **passed**, **failed** or **not run**. The examples below illustrate the checks; they are not claims that they ran.

```bash
# Production-like build and host from the repository
pnpm build
pnpm start

# Crawler view and crawl files
curl -sS -A "Googlebot" https://<host>/<route> | head -n 80
curl -sS https://<host>/sitemap.xml
curl -sS https://<host>/robots.txt
```

Add task-specific evidence:

- raw HTML for one indexable, one noindex and one dynamic route, fetched with a crawler user agent;
- exactly one canonical, the expected title and description, and social tags in the initial response;
- sitemap XML that parses and contains only 200-status canonical URLs, within the documented per-file limits;
- `robots.txt` rules that agree with the route classification and reference the sitemap;
- reciprocal `hreflang` for a sample cluster, including `x-default` where used;
- a rich-results check for each structured-data type and a social preview for a representative page;
- a fetch proving staging, preview and authenticated hosts are not indexable;
- Search Console or equivalent coverage evidence where access exists.

Complete when:

- every route has a class, a canonical decision and a metadata source;
- the canonical host, redirect policy and URL structure are consistent across links, canonicals, sitemaps and `hreflang`;
- indexable content is present in the initial HTML or its crawler rendering is verified;
- private routes are protected by authorization and excluded from indexing and sitemaps;
- structured data matches visible content and is safely serialized;
- sitemaps and robots are generated from the route inventory and validate;
- staging and preview hosts cannot be indexed;
- the checks above ran, and anything unverified is reported as a gap.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `frontend` | The task spans rendering, navigation and discoverability | Family framing |
| `nextjs-seo` | The app is Next.js and metadata APIs or file conventions are the question | Next.js implementation |
| `nextjs-rendering` | Static, dynamic, streaming or client rendering determines the crawl result | Rendering behavior |
| `nextjs-caching` | Metadata or sitemap staleness is the issue | Cache and revalidation |
| `nextjs-architecture` | Route tree, locale segments or URL structure is the question | Route architecture |
| `frontend-internationalization` | Locale negotiation, translated slugs or RTL content is the main task | i18n implementation |
| `frontend-navigation` | Internal links, breadcrumbs, history or route transitions are the issue | Navigation model |
| `frontend-performance` | Page weight or rendering delays affect crawl or LCP | Measured performance |
| `performance` | The measurement method or budget is unresolved | Measurement discipline |
| `html-css` | Semantics, headings or document structure are the concern | Markup fundamentals |
| `security-web-security` | Metadata or JSON-LD is an injection sink, or headers affect indexing | Injection controls |
| `testing` | Crawler-view and metadata regression checks need a home | Test strategy |
| `react` | Client rendering and server rendering boundaries determine the head | Framework behavior |
| `vue`, `angular`, `svelte`, `solidjs` (planned) | The detected framework is one of these | Framework adaptation; no guidance exists yet |

## External recommendations

None. Crawl and metadata behavior is defined by search engines, standards and the installed framework; no external skill is required or bundled. First-party fallback: this skill, `nextjs-seo` for Next.js, `frontend-internationalization` and the official search-engine documentation in Sources.

## Sources

- Google Search Central, *Canonicalization* (last updated 2026-08-20) and *How to specify a canonical URL* (checked 2026-12-08): https://developers.google.com/search/docs/crawling-indexing/canonicalization
- Google Search Central, *Build and submit a sitemap* (last updated 2026-12-07): https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Google Search Central, *Robots meta tag specifications* (last updated 2026-03-24) and *Robots.txt introduction* (last updated 2025-12-10): https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
- Google Search Central, *Localized versions of your pages* (last updated 2026-09-21): https://developers.google.com/search/docs/specialty/international/localized-versions
- Google Search Central, *Intro to structured data* (last updated 2025-12-10): https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data
- Google Search Central, *Understand JavaScript SEO basics* (last updated 2026-03-04): https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- Google Search Central, *Influencing title links* (last updated 2025-12-10): https://developers.google.com/search/docs/appearance/title-link
- Schema.org, *Schema.org 30.1* (development release, checked 2026-12-08): https://schema.org/version/latest/
- IETF, *RFC 9309, Robots Exclusion Protocol*, September 2022: https://www.rfc-editor.org/rfc/rfc9309
- W3C Internationalization, *Declaring language in HTML* (living document, checked 2026-12-08): https://www.w3.org/International/questions/qa-html-language-declarations
- All pages accessed 2026-12-08. Search-engine behavior and framework metadata APIs change; verify the installed framework and the deployed response.

## Reference map

| File | Load when |
|---|---|
| [Crawl and index](references/crawl-and-index.md) | Classifying routes, choosing rendering, writing robots rules or diagnosing indexing |
| [Metadata and canonicals](references/metadata-and-canonicals.md) | Designing titles, descriptions, social tags, canonicals and redirect policy |
| [Structured data and i18n](references/structured-data-and-i18n.md) | Adding JSON-LD, planning locale URLs, `hreflang` or sitemap alternates |
| [Failure modes](references/failure-modes.md) | Diagnosing missing, conflicting or stale search signals |
| [Sources](references/sources.md) | Checking a Google, Schema.org, W3C or RFC claim and its date |
