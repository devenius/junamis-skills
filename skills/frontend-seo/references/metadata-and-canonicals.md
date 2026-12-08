# Metadata, canonicals and URL policy

## When to load this reference

Load when writing per-route titles and descriptions, choosing a canonical, designing social cards, or defining the host and redirect policy that every other signal depends on.

## Canonical host and URL policy

Decide once and apply everywhere:

| Decision | Options | Consequence |
|---|---|---|
| Host | Apex versus `www` | One must redirect to the other |
| Scheme | HTTPS only | HTTP redirects permanently |
| Trailing slash | With or without | Pick one; redirect the other |
| Case | Lowercase paths | Mixed case creates duplicates |
| Query parameters | Which are meaningful | Tracking and sort parameters create duplicates |
| Locale prefix | Path, subdomain or separate domain | Affects `hreflang` and sitemaps |
| Pagination | Distinct URLs | Do not canonicalize pages to page 1 |

The canonical host appears in absolute canonicals, sitemaps, `hreflang`, social images and internal links. A proxy or edge rewrite that changes the public URL must be reflected in all of them.

## Titles and descriptions

| Element | Guidance | Failure |
|---|---|---|
| `<title>` | Unique, descriptive, matches page intent; site name as a suffix if useful | Same title on every page, keyword stuffing |
| Meta description | Accurate summary of visible content; not a ranking guarantee | Generic or missing |
| Heading structure | One clear `h1` that matches the page topic; logical `h2`/`h3` | Multiple `h1`s used for styling, skipped levels |
| Visible content | Must support the title and description | Metadata promises content the page lacks |

Search engines may rewrite titles and descriptions. Write for users and clarity; do not assume exact display. Avoid character-count absolutism: a title cut in one result may be shown in full in another.

## Canonicalization

A canonical link is a hint that consolidates signals. It does not redirect users and does not guarantee selection.

Rules:

- Every indexable page should emit one absolute canonical to its own preferred URL.
- The canonical must return 200, use the canonical host and scheme, and appear in the sitemap.
- Do not canonicalize to a redirect, a noindexed URL, a 404 or a URL with tracking parameters.
- Do not emit two canonical links from a layout and a page.
- Canonicalize duplicates: parameter variants, print views, syndicated copies, case variants and alternate sort orders.
- For syndicated content, the original publisher should be canonical; a republisher should canonicalize to the original only when that is the intended policy.
- Paginated pages self-canonicalize; do not point page 2 at page 1.

If metadata must be added by JavaScript, prefer adding it in the initial HTML. Conflicting client and server canonicals are worse than a single server-rendered one.

## Social metadata

| Field | Purpose | Note |
|---|---|---|
| `og:title`, `og:description` | Link preview title and text | May differ slightly from the search title |
| `og:image` | Preview image | Use a stable absolute URL and a sensible aspect ratio |
| `og:url` | Canonical social URL | Should match the canonical |
| `og:type` | Content type | `website`, `article`, `product` where supported |
| `twitter:card` | Card layout | `summary_large_image` when an image is present |
| Image alt | Accessibility and description | Required where the platform supports it |

Social crawlers often do not run JavaScript and may cache aggressively. Serve tags in the initial HTML, make the image URL stable, and re-scrape after changing it. A preview that works in one platform can fail in another; test the platforms that matter.

## Structured metadata for sharing

- Open Graph and Twitter tags are separate from schema.org JSON-LD; both may be needed.
- Do not put personal data, draft titles or internal identifiers in social tags.
- A default image is better than a broken one, but a per-page image is better for engagement.
- Keep image dimensions and content type consistent; a slow image can produce an incomplete preview.

## Redirect policy

| Change | Redirect | Keep |
|---|---|---|
| HTTP to HTTPS | 301/308 per host | HSTS after audit |
| Apex to `www` or reverse | 301/308 | One canonical host |
| Path rename | 301/308 to the final path | Internal links updated |
| Deleted content | 410 or 404 | Related pages linked |
| Temporary promotion | 302/307 | Original URL |
| Locale move | 301/308 plus `hreflang` update | Sitemap alternates |

One hop to the final destination. Update sitemaps and internal links so crawlers do not need the redirect. Keep a redirect map under version control with an owner.

## Metadata review checklist

- Is the title unique and consistent with the visible page?
- Is the description accurate and not duplicated across the site?
- Is there exactly one canonical, absolute and self-referential?
- Does every canonical return 200 on the canonical host?
- Do social tags use absolute URLs and a stable image?
- Are `noindex` pages excluded from the sitemap?
- Do internal links point to canonical URLs, not redirects?
- Does the raw HTML contain the tags, or only the hydrated DOM?
- Are locale alternates and canonical URLs consistent?
- Is the metadata generated from the same data as the page content?

## Sources

- Google Search Central, *Canonicalization* (last updated 2026-08-20): https://developers.google.com/search/docs/crawling-indexing/canonicalization
- Google Search Central, *Influencing title links* (last updated 2025-12-10): https://developers.google.com/search/docs/appearance/title-link
- Google Search Central, *Robots meta tag specifications* (last updated 2026-03-24): https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
- Google Search Central, *Build and submit a sitemap* (last updated 2026-12-07): https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- MDN, *`<link>`* and *`<meta>`* references (living documents, checked 2026-12-08): https://developer.mozilla.org/en-US/docs/Web/HTML/Element/link
