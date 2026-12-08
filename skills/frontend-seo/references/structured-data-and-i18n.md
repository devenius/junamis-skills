# Structured data and internationalization

## When to load this reference

Load when adding JSON-LD, choosing schema types and required properties, or planning locale URLs, `hreflang`, sitemap alternates and right-to-left content.

## Structured data principles

- Describe the visible content, not an idealized or promotional version of it.
- Use Schema.org vocabulary and Google's documented eligibility requirements for rich results.
- JSON-LD is the preferred format; it separates data from markup and is easier to validate.
- Mark up entities the page actually contains: product, offer, article, breadcrumb, organisation, event, FAQ, recipe, course, local business.
- Do not add markup for content hidden from users or for claims the business cannot support.
- Rich results are eligibility, not a ranking guarantee.

## Safe serialization

JSON-LD is a script sink. A value containing `</script>` can break out of the block.

1. Build a plain object.
2. Serialize with a JSON encoder.
3. Escape `<` in the serialized string, for example to `\u003c`. Escaping `>` and `&` is optional but reduces parser ambiguity.
4. Insert the result with the framework's safe script mechanism or a server template; do not concatenate raw user HTML.
5. Add a test with a name or description containing `</script>` and confirm the page parses and the value renders as data.

Do not use `JSON.stringify` output directly in an HTML context without escaping `<`. Do not place user HTML in a JSON-LD field and call it safe because it is JSON.

## Common types and required shape

| Type | Typical required properties | Common mistake |
|---|---|---|
| `Organization` | `name`, `url`, `logo` where used | Logo points at a page, not an image |
| `WebSite` | `name`, `url` | Duplicate site entities on every page without IDs |
| `BreadcrumbList` | Ordered `itemListElement` with `position`, `name`, `item` | Positions missing or not ordered |
| `Product` | `name`, `image`, `offers` or `aggregateRating` as applicable | Price or availability missing |
| `Offer` | `price`, `priceCurrency`, `availability` | Currency omitted or locale-formatted |
| `Article` | `headline`, `image`, `datePublished`, `author` | Dates not ISO 8601 or author not an entity |
| `Event` | `name`, `startDate`, `location` | Time zone or status omitted |
| `FAQPage` | `mainEntity` questions and accepted answers | Marking up content not visible on the page |
| `Course` | `name`, `description`, `provider` | Provider missing or not an organisation |

Validate with the search engine's rich-results tool and a schema validator. Required properties change; check the current documentation for the type and market.

## Identifiers and relationships

- Use stable `@id` values for entities that appear on many pages, such as the organisation or website.
- Reference an entity by `@id` instead of repeating the full object.
- Keep the same entity consistent across pages: name, URL and logo should not conflict.
- Do not invent ratings, reviews, prices or availability.
- Localized pages can describe localized entities, but the organisation identity should stay consistent.

## Internationalization URL model

| Model | Example | Strength | Risk |
|---|---|---|---|
| Path prefix | `/en/`, `/fr/` | One host, simple CDN | Locale must be crawlable and canonical |
| Subdomain | `fr.example.com` | Clear separation | More hosts, certificates and sitemaps |
| Separate domain | `example.fr` | Strong local signal | Expensive, fragmented authority |
| Query parameter | `?lang=fr` | Easy to add | Often a duplicate and crawlability risk |
| Cookie or browser negotiation | No distinct URL | Simple for users | Not reliably crawlable or shareable |

Prefer a distinct crawlable URL per locale. Each locale page should self-canonicalize to its own URL and list every alternate, including itself.

## hreflang rules

- Each page in a cluster lists all language-region versions, including a self-reference.
- Links must be reciprocal: if A points to B, B must point to A.
- Use valid language and optional region codes, for example `en`, `en-GB`, `pt-BR`.
- `x-default` points at the global selector or default page for unmatched users.
- Absolute URLs only; they must return 200 and match the canonical.
- Do not point `hreflang` at a redirect, a noindex page or a different piece of content.
- Keep `hreflang` and sitemap alternates consistent; do not maintain two conflicting lists.
- A missing return link can cause the whole cluster to be ignored.

Example shape (values illustrative, not a claim about a live site):

```html
<link rel="alternate" hreflang="en" href="https://example.com/en/page" />
<link rel="alternate" hreflang="fr" href="https://example.com/fr/page" />
<link rel="alternate" hreflang="x-default" href="https://example.com/page" />
```

## Sitemap alternates

Sitemaps can declare locale alternates with `xhtml:link`. Use the same cluster as the page tags: every URL lists every alternate, and each alternate is a canonical, indexable 200 URL. Sitemap alternates do not replace on-page `hreflang`.

## Localized metadata

- Translate titles and descriptions; do not machine-copy the English text into every locale.
- Translate or transliterate slugs deliberately and keep redirects for changed slugs.
- Set the document `lang` and `dir` attributes correctly; RTL affects layout, not only text.
- Format dates, numbers, prices and addresses for the locale, and keep structured-data values machine-readable.
- Social images with text need per-locale variants or a text-free design.
- Do not let a locale fall back silently to English content while claiming a localized URL.

## Verification

- Parse every JSON-LD block and validate required properties for its type.
- Confirm structured data matches visible content on the rendered page.
- Check one full `hreflang` cluster for reciprocity, self-reference, `x-default` and 200 status.
- Compare sitemap alternates with the page tags.
- Fetch each locale with a crawler user agent and confirm the correct language and canonical.
- Check that switching locale preserves the page, not just the homepage.

## Sources

- Google Search Central, *Intro to structured data* (last updated 2025-12-10): https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data
- Google Search Central, *Localized versions of your pages* (last updated 2026-09-21): https://developers.google.com/search/docs/specialty/international/localized-versions
- Google Search Central, *Build and submit a sitemap* (last updated 2026-12-07): https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Schema.org, *Schema.org 30.1* (development release, checked 2026-12-08): https://schema.org/version/latest/
- W3C Internationalization, *Declaring language in HTML* (living document, checked 2026-12-08): https://www.w3.org/International/questions/qa-html-language-declarations
