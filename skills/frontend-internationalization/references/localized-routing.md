# Localized routing

## When to load this reference

Load when choosing how locale appears in URLs, preserving a locale across links and redirects, aligning `<html lang>` with the route, emitting `hreflang` and canonical metadata, or debugging a page that switches language on navigation or serves the wrong cached locale.

## URL strategy

| Strategy | Example | Best for | Main risk |
|---|---|---|---|
| Path prefix | `/fr/pricing` | Public, crawlable, shareable pages | Links and redirects that drop the prefix |
| Subdomain | `fr.example.com/pricing` | Brand or market separation | Cookie scope, TLS, duplicated configuration |
| Query parameter | `/pricing?lang=fr` | Low-effort addition | Weak canonicalization and lost state |
| No URL marker | Locale from cookie or header | Signed-in apps with a stable preference | Not shareable or crawlable; cache variation |
| Hash | `/#/fr/pricing` | Legacy client-only apps | Fragments are not sent to the server; SEO and caching suffer |

A public product usually benefits from a URL-visible locale. A signed-in app can use an account preference without a URL marker, but it still needs a canonical way to render the first request and a visible switcher.

Do not mix strategies without a rule. If `/fr/...` is canonical, a `?lang=fr` URL should redirect or canonicalize to it, not render a duplicate.

## Locale detection and redirects

- Resolve the locale once in a shared layer. The server render, client hydration, metadata and API calls must agree.
- A redirect based on `Accept-Language` should be a deliberate entry behavior with a cookie or URL that prevents a loop. A user who chooses English must not be redirected back to French on every request.
- Do not redirect by IP alone. It is wrong for VPNs, travel, multilingual countries and users who prefer another language.
- Preserve the path, query and hash where safe when switching locale. Do not preserve a fragment that identifies a resource in another language if it no longer exists.
- Validate the target locale against the supported allowlist before redirecting. An arbitrary locale segment can become an open redirect or a path traversal attempt if used in a filesystem path.
- Use a 302/307 for a temporary negotiation redirect and a permanent redirect only when the URL mapping is truly permanent. Cache the decision accordingly.

## `lang`, `dir` and document metadata

- `<html lang>` must be the locale of the rendered text, not the requested locale. If a `fr-CA` page falls back to `fr`, the tag may be `fr-CA` only if the content is genuinely Canadian French; otherwise use the language actually rendered.
- `<html dir>` must match the base direction. For mixed content, set direction at the smallest correct scope, not only at the root.
- The document `<title>`, meta description and Open Graph locale should match the rendered language. Translating the body but not the title is a common defect.
- A localized route should have one canonical URL. Alternate language versions are alternates, not duplicates.
- If the server chooses content from `Accept-Language` without a URL marker, set `Vary: Accept-Language` and `Content-Language`. Otherwise a CDN can serve French to an English reader.
- If the URL carries the locale, `Vary` on `Accept-Language` is usually unnecessary for that response; confirm the CDN's cache key.

## `hreflang`

Emit a set of `<link rel="alternate" hreflang="..." href="...">` entries:

- one per supported locale, including the current page;
- absolute URLs, not relative fragments;
- reciprocal: if A points to B, B points to A;
- self-referential for the current locale;
- `x-default` for the selector or default page when the product has one;
- only for pages that actually exist in that locale, not for a redirect chain or a 404.

Do not emit `hreflang` for a locale whose page is a machine-translated stub or a duplicate of another language. Search engines may ignore the whole set.

The SEO strategy, sitemap inclusion and canonical rules belong to `frontend-seo`; this reference defines the locale values and page mapping it consumes.

## Link generation

- Centralize localized link building. A raw `<a href="/pricing">` in a translated page silently drops the locale.
- Framework link components may or may not preserve a locale prefix automatically. Verify the installed router; do not assume.
- External links, downloads and `mailto:` do not need a locale prefix.
- A language switcher links to the equivalent page in the target locale when it exists, otherwise to that locale's home or a clearly labeled fallback. Do not send the user to a generic page without explanation.
- Preserve query state that is meaningful across locales (filters, pagination) and drop state that is locale-specific (a search term in the old language may still be valid; decide).
- After a locale switch, update the document language and title, keep focus on the switcher or move it to the main heading, and do not reset scroll unexpectedly.

## Server rendering and static generation

- For SSR, resolve the locale before rendering. Passing a locale from a cookie after the HTML is generated causes a mismatch.
- For static generation, build one page per locale and route; do not generate a single page that swaps text on the client if crawlability and first paint matter.
- For streaming, the shell must already carry the correct `lang`, `dir` and title. A late locale swap can cause a flash and a layout shift.
- For client-only apps, the server still needs a fallback document with a sensible `lang`; the client can correct it after resolving the preference.
- Cache localized pages by URL and locale. Do not cache a personalized page in a shared layer.

## Locale switcher contract

A good switcher:

- lists languages by their own names (`Deutsch`, `Français`, `العربية`) where the audience expects it;
- exposes the current language programmatically, not only by a flag image;
- is reachable and operable by keyboard;
- validates the target locale;
- preserves the current page when an equivalent exists;
- persists the choice for future visits;
- announces the change when it happens without a full navigation;
- does not use flags as the only language label; flags represent countries, not languages.

## Verification

- Visit every supported locale's home and one deep page directly; confirm `lang`, `dir`, title, canonical and alternates.
- Switch locale from a deep page; confirm the equivalent page, query state, focus and scroll behavior.
- Navigate with the switcher then use back and forward; confirm the locale does not flip unexpectedly.
- Request with an `Accept-Language` that differs from the URL and confirm the URL wins.
- Inspect the CDN or reverse proxy cache key for a header-negotiated page.
- Run a link checker on the localized build; a missing prefix shows up as a redirect or a default-language page.
- Validate `hreflang` reciprocity and that every target returns 200.

## Sources

- WHATWG, *HTML Living Standard*: language and directionality, https://html.spec.whatwg.org/multipage/dom.html — accessed 2026-12-08.
- W3C Internationalization, *Declaring language in HTML*, https://www.w3.org/International/questions/qa-html-language-declarations — accessed 2026-12-08.
- RFC 9110, *HTTP Semantics*: `Accept-Language`, `Content-Language`, `Vary`, June 2022, https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-08.
- RFC 5646, *Tags for Identifying Languages*, September 2009, https://www.rfc-editor.org/rfc/rfc5646.html — accessed 2026-12-08.
- MDN, *Accept-Language*, https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Accept-Language — accessed 2026-12-08.
- MDN, *HTML global attribute: lang* and *dir*, https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes — accessed 2026-12-08.
