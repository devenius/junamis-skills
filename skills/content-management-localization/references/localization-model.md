# Localization model: identity, granularity and fallback

## Identity

An item and its locale representation are different things:

- `content_id` identifies the conceptual item across locales.
- `locale` identifies the language/region representation.
- `revision` identifies a version of one locale representation.
- `translation_set` (or `localization_group`) groups the variants that are alternates of each other.

Never derive identity from the slug, title or URL. Slugs are localized and change; identity must survive a rename. Enforce uniqueness on `(content_id, locale)` and scope slug uniqueness to the URL scheme (per locale, or globally if the path is not prefixed).

A variant can be missing rather than empty. "No row" and "row with empty fields" should not mean different things by accident; define which one triggers fallback.

## Granularity

### Document-level

Each locale is a full item with its own revision, status, author, reviewer and URL.

Use when:
- each locale needs an independent editorial workflow or publish time;
- legal text or market-specific content genuinely differs;
- reviewers are organized by locale;
- the content is long-form and translation is a whole-document activity.

Watch for:
- drift: the source changes and the variants do not;
- duplicated references and media;
- N items to schedule and roll back for one campaign;
- translation sets that break when an item is duplicated.

Mitigation: a shared source reference and source revision on each variant, a translation-set link, and a staleness report.

### Field-level

One item, with fields stored per locale (a localized value table, a JSON map, or per-locale columns).

Use when:
- structure, references and taxonomy must remain identical;
- only short text varies (names, labels, alt text, descriptions);
- there are many locales and few fields;
- the product must query one item across locales.

Watch for:
- partial translations that look complete;
- per-field fallback that produces a mixed-language document;
- review that cannot see the whole locale in context;
- queries that forget the locale filter and return duplicates;
- schema growth and index design.

Mitigation: an explicit field policy, a completeness calculation, and a locale-aware read API.

### Hybrid

Localize content-bearing fields; share structural fields. Write the policy down:

| Field class | Example | Localized? |
|---|---|---|
| Identity and structure | SKU, coordinates, taxonomy IDs | No |
| Display text | Title, body, summary, slug, SEO metadata | Yes |
| Media metadata | Alt text, caption, transcript | Yes |
| Media asset | Product photo | Usually shared; locale-specific when it contains text |
| References | Related product | Shared ID, rendered in the viewer's locale |

A hybrid without a field policy becomes accidental inconsistency: two developers localize different fields and neither knows the rule.

## Fallback

Define the chain explicitly and validate it:

1. Exact locale (`pt-BR`).
2. Truncate from the right per RFC 4647 lookup (`pt`), preserving script before region.
3. Explicit overrides for cases truncation gets wrong (`es-419` for Latin America; `zh-Hant` before `zh`).
4. A configured default (`en`).
5. A terminal behavior: empty state, error, or a language selector. Never an infinite loop.

Fallback policy is per field and per purpose:

- **Required**: legal notice, safety instruction, price, checkout terms. Do not silently substitute another language; block or mark clearly.
- **Expected**: navigation, boilerplate. Fallback is acceptable but should be tracked.
- **Optional**: marketing description. Fallback is fine.

When fallback content is rendered inside a page of a different language, mark it:

```html
<p lang="en">This section is not yet available in French.</p>
```

Record the served locale in the response (for example `Content-Language` plus a diagnostic header) so support and QA can tell what happened. A fallback page should not be indexed as if it were a translation; choose `noindex` or a canonical to the source deliberately.

## Completeness

Do not model translation status as one boolean. Track per field or per document:

- `missing` — no value;
- `machine` — machine translation, unreviewed;
- `in_progress` — being translated;
- `in_review` — translated, awaiting review;
- `approved` — reviewed and accepted;
- `outdated` — source changed after approval.

Compute completeness from required fields, not from the presence of a row. A locale page can be 80% translated and still legally publishable if the remaining 20% is optional; the policy decides.

## Queries and indexes

- Every read path takes a locale and resolves fallback in one place.
- Filter by locale and publication state together; a list endpoint must not return another locale's draft.
- Index `(content_id, locale)`, the localized slug, and the fields used for search.
- For search, use a per-locale analyzer or index. Stemming and stop words are language-specific.
- Cache keys include locale and content revision.
