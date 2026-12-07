# Verification

## When to load this reference

Load before signing off metadata work: when auditing raw HTML, status codes, canonicals, sitemaps and robots, checking rich results or social previews, proving a preview host is not indexable, or turning a manual audit into a regression test.

## 1. Verify the crawler's response, not the browser DOM

Metadata can stream, be injected by JavaScript or disappear in a Client Component. Start from the bytes the crawler receives.

```bash
curl -sS -D /tmp/headers.txt -A "Googlebot" https://acme.com/products/widget -o /tmp/page.html
head -n 5 /tmp/headers.txt
grep -oE '<title>[^<]*</title>|<link[^>]+rel="canonical"[^>]*>|<meta[^>]+(og:|twitter:)[^>]*>' /tmp/page.html
```

Use a crawler user agent for at least one run and a normal browser agent for comparison. HTML-limited bots receive blocking metadata; a preview service may use a different agent again. If the tags are missing for one agent and present for another, suspect streaming metadata, not a missing export.

| Signal | Pass condition |
|---|---|
| Status | `200` for an indexable page; `301`/`308` to the canonical target; `404`/`410` for removed content. |
| `Content-Type` | `text/html; charset=utf-8` for pages; correct XML type for sitemaps. |
| `<title>` | Unique, specific, one per page, not the site default. |
| Description | Present, specific, not duplicated across the inventory. |
| Canonical | Exactly one, absolute, self-referencing for indexable pages, final 200 URL. |
| `og:url` | Matches the canonical when present. |
| `og:title` / `og:description` | Present and sensible; not the site-wide fallback. |
| `og:image` / `twitter:image` | Absolute, fetchable, correct type and dimensions, non-empty alt. |
| `hreflang` | Reciprocal set including self, valid codes, consistent with sitemap. |
| `robots` | Matches the classification: indexable pages are not `noindex`; private pages are. |
| JSON-LD | Parses, matches visible content, no executable injection. |

## 2. Canonical and redirect audit

For each canonical URL:

1. Request it with redirects disabled (`curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n'`).
2. Confirm it returns 200 directly, not a chain.
3. Confirm its own canonical points to itself.
4. Confirm the sitemap contains that exact URL and no other variant.
5. Confirm internal links use it, not `?utm_` or a redirected host.

Common failures:

- canonical `http://` while the site serves `https://`;
- canonical `www` while the host redirects to apex (or the reverse);
- canonical with a trailing slash while the server redirects to the non-slash form;
- canonical to a page that is itself `noindex`;
- one canonical in HTML and a different one in an HTTP `Link` header;
- layout-level canonical leaking to child routes.

Google may ignore conflicting signals and choose its own canonical. Fix the source rather than adding another tag.

## 3. Sitemap validation

```bash
curl -sS https://acme.com/sitemap.xml -o /tmp/sitemap.xml
xmllint --noout /tmp/sitemap.xml
grep -c '<loc>' /tmp/sitemap.xml
grep -oE '<loc>[^<]+</loc>' /tmp/sitemap.xml | sed -E 's#</?loc>##g' | head
```

| Check | Requirement |
|---|---|
| XML validity | Parses; correct `urlset` namespace; no HTML error page. |
| Size | At most 50,000 URLs and 50 MB uncompressed per file. |
| Scope | Only canonical, indexable, 200 URLs from the route inventory. |
| Exclusions | No drafts, account/admin pages, search results, tracking URLs or redirects. |
| `lastModified` | Reflects content updates; not a per-request timestamp. |
| Alternates | Match the page hreflang cluster, including self. |
| Shards | `generateSitemaps` returns stable ids; `/sitemap/[id].xml` resolves; the index or robots file references every shard. |
| Freshness | The route is static/revalidated as intended; inspect the build route table for `○` versus `ƒ`. |

In Next.js 16, await the sitemap `id`: `const shard = Number(await id)`. A synchronous read returns a Promise and silently produces wrong URLs or `NaN`.

## 4. Robots checks

```bash
curl -sS https://acme.com/robots.txt
```

- The file is served from the site root, not a nested path.
- It references the sitemap with an absolute URL.
- `Disallow` paths match the classified private/low-value areas; it does not block CSS, JS or images needed to render indexable pages.
- A `noindex` page is not also disallowed if you need crawlers to see the directive. If it is disallowed, rely on authentication and consider removing the URL from the index another way.
- Staging and preview responses include `noindex` (meta tag or `X-Robots-Tag`) or require authentication.
- Environment-specific rules are not copied between hosts. A production `robots.txt` should not mention staging.

Remember: `robots.txt` controls crawling, not indexing. A disallowed URL can still be indexed without a snippet.

## 5. Social preview and rich results

| Check | Tool or method |
|---|---|
| Facebook/Meta preview | Sharing debugger on a production-like URL; refresh the cached scrape after changes. |
| X/Twitter card | Card validator; verify `twitter:card`, image, title and description. |
| Slack/LinkedIn preview | Post in a private channel or use the platform's inspector; HTML-limited bots should receive blocking metadata. |
| Rich results | Google Rich Results Test for each JSON-LD type; Schema Markup Validator for syntax and vocabulary. |
| Image bytes | `curl -I` the image URL; verify 200, `content-type`, dimensions with an image tool. |
| Per-locale | Repeat for one URL per locale; compare canonical, `og:locale`, `hreflang` and image. |

Social platforms cache aggressively. A correct page can show an old card until the platform refetches; record that as a cache delay, not a metadata bug.

## 6. Staging and environment isolation

- Fetch the preview hostname with a crawler agent and confirm `noindex` or an auth challenge.
- Confirm preview metadata does not set `metadataBase` to the preview origin for production builds.
- Confirm the preview sitemap is absent, empty or disallowed; it must not advertise preview URLs.
- Do not let a shared CDN or proxy strip `X-Robots-Tag`.
- If `proxy.ts`/`middleware.ts` rewrites hosts, test the final response, not only the incoming request.

## 7. Turn the audit into a regression test

At minimum, keep one automated test per risk:

- fetch a representative dynamic route and assert the title, exactly one canonical and the OG image URL;
- assert a private route returns an auth response or contains `noindex`;
- parse the sitemap and assert no private or redirect URL appears;
- render a record containing `</script>` and assert the JSON-LD remains a single inert script;
- assert the preview environment sends a noindex directive.

A snapshot of the whole `<head>` is brittle. Assert the specific fields that carry the policy.

## 8. Completion checklist

- [ ] Raw HTML fetched with a crawler agent for an indexable, a noindex and a dynamic route.
- [ ] Status codes and redirect targets verified with redirects disabled.
- [ ] One absolute self-canonical per indexable URL; no canonical to a redirect or noindex page.
- [ ] Title and description are unique and content-specific.
- [ ] OG/Twitter tags and image bytes verified; social preview refreshed.
- [ ] hreflang is reciprocal and matches sitemap alternates.
- [ ] Sitemap parses, stays within limits, and contains only canonical indexable URLs.
- [ ] Robots rules, sitemap reference and noindex directives agree with the route classification.
- [ ] JSON-LD validates and the injection case is covered by a test.
- [ ] Staging/preview cannot be indexed.
- [ ] Commands, hosts and agents used are recorded, and any check not run is reported.

## Sources

- Google Search Central, "Googlebot" and "Verify Googlebot", accessed 2026-12-07: https://developers.google.com/search/docs/crawling-indexing/googlebot
- Google Search Central, "How to specify a canonical URL", accessed 2026-12-07: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- Google Search Central, "Build and submit a sitemap", accessed 2026-12-07: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Google Search Central, "Robots meta tag and X-Robots-Tag specifications", accessed 2026-12-07: https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
- Google Search Central, "Rich Results Test", accessed 2026-12-07: https://search.google.com/test/rich-results
- Next.js, "Metadata and OG images", last updated 2026-08-25, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/metadata-and-og-images
- Next.js, "`sitemap.xml`", last updated 2026-11-26, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
- MDN, "HTTP response status codes", accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status
