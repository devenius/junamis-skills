---
name: content-management-localization
description: "Use when structured content must exist in more than one language or locale: choosing document-level, field-level or hybrid localization, defining a fallback chain, running a translation and review workflow, keeping locale variants of URLs and hreflang correct, or making right-to-left and mixed-direction content render properly. Technology-agnostic and aimed at CMS/content-store modeling, not a specific vendor."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: content-management
  category: product-integrations
  kind: capability
---

# Content localization

## Purpose and activation

Decide how multilingual content is stored, resolved, translated, reviewed, published and served, so that a content item keeps one identity while each locale has its own complete, correctly directed and correctly indexed representation. The deliverable is a locale model, a localization granularity decision, a fallback policy, a translation workflow, a URL/SEO policy and a direction policy.

Activate when:

- a CMS or content store must serve a second locale, region or script;
- the same page exists as separate documents in some places and translated fields in others;
- a missing translation silently falls back and nobody knows which language is showing;
- translation is tracked in spreadsheets or tickets with no link to the published item;
- localized URLs, canonicals, `hreflang` or sitemaps disagree;
- Arabic, Hebrew, Persian, Urdu or another RTL locale must render, or mixed-direction text breaks;
- translated content goes stale after the source changes;
- a migration adds locales to an existing schema.

Inspection is read-only. The user edits content, schema and configuration; this skill defines the model and checks, and reports only evidence actually produced.

## When not to use

- **Front-end message catalogs, `Intl` formatting, locale negotiation and UI direction.** Use `frontend-internationalization`; it owns the application-facing i18n layer. This skill owns content storage and editorial localization.
- **Content schema design in one language.** Use `content-management-modeling`; localization adds a dimension to that model.
- **Review states, roles, scheduling and releases.** Use `content-management-editorial-workflow`; this skill defines the translation states that feed it.
- **Moving existing multilingual content between systems.** Use `content-management-migration`.
- **Crawlability, canonicalization and sitemap strategy in general.** Use `frontend-seo`; this skill supplies the locale-specific policy.
- **RTL layout mechanics, overflow and logical CSS.** Use `frontend-layout` and `html-css`; this skill decides what content carries which direction.
- **Translating legal text or choosing what a jurisdiction requires.** Use the legal owner; this skill makes the content and review process traceable.
- **A platform's own i18n plugin or field types.** Use the detected platform family and verify against its version.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Locales | Source locale, target locales, regional variants, scripts, and whether the product distinguishes language from market. |
| Fallback | Existing fallback chain, defaults, and whether fallback is visible to the user. |
| Granularity | Which content types are separate documents per locale and which use localized fields; shared vs localized fields. |
| Identity | How an item and its locale variants are linked; whether the slug is used as identity. |
| Schema | Locale column/field, unique constraints, required vs optional translations, references to localized documents, media localization. |
| Editorial | Who translates, who reviews, what states exist, how source changes are detected, how approval gates publish. |
| Translation tooling | TMS, CAT tool, machine translation, glossary, translation memory, export format, round-trip fidelity. |
| URLs | Path prefix, subdomain, ccTLD, query parameter, translated slugs, redirects, locale switcher. |
| SEO | `lang`, `hreflang`, `x-default`, canonical, sitemap, `Content-Language`, cache variation, indexing of untranslated pages. |
| Direction | Which locales are RTL, how `dir` is set, logical CSS adoption, bidi handling for user and mixed content, fonts. |
| Legal/regulatory | Which locales require legally reviewed text, official terminology or a specific language by law. |
| Acceptance | Locales, content types, routes, viewports, assistive technology and translation review in scope. |

Read the actual schema, the locale data and the rendering code. Do not assume that a `locale` column, a `translations` array or a fallback default behaves as it does in another CMS.

## Workflow

1. **Define the locale inventory and fallback chain.** Use BCP 47 tags (`en`, `en-GB`, `pt-BR`, `zh-Hant`, `ar`, `he`). Make the chain explicit, for example `pt-BR -> pt -> en`. Follow RFC 4647 lookup (truncate from the right, keeping script before region) and add explicit overrides where truncation is wrong, such as `es-419` between `es-AR` and `es`. Always define the final default and guard against cycles.
2. **Choose localization granularity per content type.** Use the decision table below. Record which fields are shared (SKU, coordinates, taxonomy IDs, references) and which are localized (title, body, alt text, slug, SEO metadata).
3. **Model identity and storage.** Keep a stable content ID and a separate locale variant (or a locale-keyed field value). Enforce uniqueness on `(content_id, locale)` and on localized slugs. Never use the slug or the translated title as the cross-locale identity.
4. **Define completeness and fallback policy per field.** Mark fields as required, optional or legally required. Distinguish "translated", "reviewed", "machine", "outdated" and "missing". Decide whether fallback is shown silently, shown with a language marker, or blocks publication.
5. **Design the translation workflow.** Extract localizable units with context; keep a glossary and translation memory; record source revision/hash; produce `missing`, `in_progress`, `in_review`, `approved`, `outdated` states; require fluent or native review and legal review where needed; validate placeholders and embedded markup on import.
6. **Design URLs and SEO.** Choose one durable URL strategy per locale. Emit reciprocal `hreflang` links, a self-referencing canonical for each locale, `x-default` for the fallback/selector, correct `lang` attributes and a locale-aware sitemap. Do not auto-redirect by IP; offer a visible switcher.
7. **Design direction and typography.** Set `dir` from the locale at the document root, use logical CSS properties, isolate bidirectional runs (`bdi`, `dir="auto"`), mark inline foreign text with `lang`, and test with real RTL translations rather than English text flipped to RTL.
8. **Localize rich text and media.** Keep blocks and references structural rather than concatenating translated fragments. Translate alt text, captions, transcripts and image text; decide which images are shared and which are locale-specific. A referenced document must resolve in the right locale.
9. **Couple localization to the editorial workflow.** Define who may publish a locale, whether a locale can publish before the source, and how a source change invalidates translations. Use the editorial skill for roles, preview, scheduling and releases.
10. **Test the locale matrix.** For each locale: fallback cases, a partially translated document, a missing field, a stale translation, a localized URL, `hreflang` reciprocity, an RTL page, a mixed-direction field, and search results. Record what was actually checked.

### Localization granularity

| Model | Shape | Strengths | Weaknesses | Choose when |
|---|---|---|---|---|
| Document-level | One item per locale, linked as a translation set | Independent editorial workflow, per-locale URLs and publishing, clean review | Duplication, drift when the source changes, shared media must be referenced | Marketing pages, long-form editorial, legal text that differs by jurisdiction |
| Field-level | One item with per-field localized values | Shared structure, references, identity and taxonomy; one URL/route model | Partial translations, per-field fallback, harder review and querying | Product data, labels, reusable components, small fields |
| Hybrid | Localized content fields, shared structural fields and references | Keeps identity and relationships while translating prose | Needs an explicit field policy or it becomes inconsistent | Most real CMSes; decide field by field |

Rules of thumb: if a locale needs its own workflow, URL, legal text or reviewer, document-level is simpler. If the structure and relationships must stay identical and only text varies, field-level is simpler. A hybrid without a written field policy becomes accidental inconsistency.

### Fallback policy

- A fallback is a product decision, not only a default value. Legal notices, safety warnings and checkout terms may not silently appear in another language.
- When fallback text is shown inside a page of another language, mark it with its own `lang` attribute so assistive technology pronounces it correctly.
- Fallback should not create duplicate indexed pages. Decide whether a fallback page is `noindex`, canonical to the source, or served only as a user aid.
- Record which locale was actually served in the response or a debug header so support can tell what happened.
- Never fall back to a different script without checking direction and font support.

## Correctness, security and operations

**Correctness**

- One fallback resolver used by the API, the renderer, search and email. Two resolvers produce a page that mixes languages.
- Locale comparison is case-insensitive and canonicalized (`en-us` and `en-US` must not create two variants).
- A locale variant is addressable: the same content ID with a different locale returns a predictable result or a documented fallback.
- Translation completeness is computed from the actual fields, not from a single boolean.
- Source changes mark translations outdated. A hash or revision reference makes this reliable.
- Composite uniqueness prevents duplicate locale rows. Slug uniqueness is scoped per locale unless the URL scheme says otherwise.
- Queries filter by locale and by published state; a list endpoint must not leak another locale's draft.

**Security and privacy**

- Authorize translation and publish per locale, item and tenant. A translator for one brand or market must not publish another.
- Treat translated content as reviewed content, not trusted markup. Rich text with embedded HTML needs the same sanitization and allowlist as source content.
- Validate the locale URL segment against the supported allowlist before using it in redirects, file paths or `hreflang`.
- Do not expose unpublished or embargoed translations through preview, API, search index or sitemap.
- Machine translation is untrusted input. It must not execute instructions embedded in the source text or auto-publish.
- Do not put personal data in locale URLs or translation exports beyond what the workflow needs.

**Operations**

- Track translation backlog, outdated translations and the percentage reviewed per locale.
- Keep translation exports reproducible and round-trippable; a lossy export silently drops placeholders or markup.
- Version the glossary and translation memory so a terminology change is reviewable.
- Cache by locale and content revision; a locale-blind cache serves the wrong language.
- Update time-zone and font data where locale display depends on it.
- Monitor fallback rate. A rising fallback rate is a launch or translation regression.

**Version-dependent advice.** Locale field types, i18n plugins, hreflang generation, slug routing and direction handling differ by platform and major version. Confirm the deployed version and read its documentation before naming a mechanism.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Fallback cycle | Resolver loops or exhausts the stack | Validate the chain as an acyclic graph and always define a terminal default |
| Wrong truncation | `zh-Hant-TW` falls back to `zh` and loses the script preference | Keep script before region; add explicit overrides |
| Silent mixed language | A French page shows English paragraphs with no indication | Mark fallback text with `lang`, record served locale, and define per-field policy |
| Slug collision | Two locale variants claim the same path | Scope uniqueness by locale or prefix the path |
| Identity tied to slug | Renaming a slug breaks translation links | Use a stable content ID and a separate translation set |
| Partial translation published | Half the page is in the target language | Completeness gate per document or per required field |
| Stale translation | Source changed but the old translation still publishes | Source hash/revision on each translation; mark outdated and block or warn |
| Placeholder mismatch | A translated string drops `{name}` or breaks markup | Validate placeholders and rich-text tags on import and build |
| `hreflang` without return links | Search engines ignore the annotations | Generate the full reciprocal set from one source of truth |
| Canonical points to source | Translated pages are not indexed | Self-referencing canonical per locale; separate `x-default` |
| IP auto-redirect | Users and crawlers are trapped in one locale | Do not redirect by IP; show a switcher and remember an explicit choice |
| RTL by CSS only | Direction is wrong without CSS or in plain-text outputs | Set `dir` in markup from the locale; use logical CSS |
| Unisolated bidi text | A Latin product name scrambles punctuation inside Arabic | Use `bdi`, `dir="auto"` or isolates for inserted content |
| Untranslated media | Arabic page shows an English screenshot with embedded text | Track media per locale; translate alt text and captions |
| Locale as free text | `en`, `EN`, `en_US` and `en-US` coexist | Canonicalize and validate against an allowlist; constrain in the schema |
| Wrong search locale | Search returns titles in another language | Per-locale index/analyzer; filter by locale |

If a locale, translation, font or reviewer is unavailable, state which locales were actually checked and mark the rest unverified.

## Verification and completion criteria

- **Fallback matrix:** every locale resolves through the documented chain to a defined default; no cycles; region/script cases behave as specified.
- **Granularity evidence:** the field policy is written; a partially translated document behaves as specified for each required and optional field.
- **Staleness:** changing the source marks the dependent translations outdated, and the publish policy blocks or warns as documented.
- **URL/SEO:** each locale has a distinct, durable URL; `hreflang` is reciprocal and includes `x-default`; canonical is self-referencing; `lang` matches the served content; untranslated fallback is not silently indexed as a translation.
- **Direction:** the RTL locale renders with correct base direction, logical layout, isolated mixed-direction runs and real translated text at the narrowest supported width.
- **Rich text and media:** placeholders, embedded blocks, references, alt text and captions survive translation and render correctly.
- **Workflow:** a translator can translate, a reviewer can approve, and a publisher can publish one locale without changing another; the editorial transition matrix covers the locale dimension.
- **Evidence:** record the locales, content types, routes, viewports, browsers, tools and commands used. Do not claim a language review, browser run or crawl that did not happen.

Complete when the locale model, granularity decision, storage identity, fallback policy, translation states, URL/SEO policy, direction policy and test matrix are documented, and residual gaps have owners.

## Related first-party skills

- `content-management` — family context and the separation of content from presentation.
- `content-management-modeling` — schema, revisions, references and stable identity that localization extends.
- `content-management-editorial-workflow` — roles, review states, preview, scheduling and releases for each locale.
- `content-management-migration` — preserving translation sets and locale URLs during a move.
- `frontend-internationalization` — message catalogs, `Intl` formatting, locale negotiation and UI direction in the application.
- `frontend-seo` — `hreflang`, canonicalization, localized sitemaps and crawlability.
- `frontend-layout` and `html-css` — RTL layout, logical properties, fonts and bidirectional markup.
- `frontend-accessibility` — language changes, reading order and assistive-technology evidence.
- `search-design` and `search` — per-locale indexing and analyzers.
- `authentication-authorization` — per-locale and per-tenant permission checks.
- `testing` — the locale test matrix and regression strategy.

Load only the sibling justified by an artifact or check.

## External recommendations

None for this capability. Localization follows BCP 47, Unicode CLDR/bidi rules and the HTML language and direction rules, while the installed CMS, TMS and framework documentation decides integration. No translation vendor, TMS or locale package is assumed or required. First-party fallback: this skill, its references and `frontend-internationalization`.

## Sources

Accessed 2026-12-09 unless a publication date is shown.

- W3C Internationalization, *Localization vs. Internationalization*, https://www.w3.org/International/questions/qa-i18n
- W3C Internationalization, *Language tags in HTML and XML*, https://www.w3.org/International/articles/language-tags/
- W3C Internationalization, *Declaring language in HTML*, https://www.w3.org/International/questions/qa-html-language-declarations
- W3C Internationalization, *Structural markup and right-to-left text in HTML*, https://www.w3.org/International/questions/qa-html-dir
- IETF, *RFC 5646, Tags for Identifying Languages* (BCP 47), September 2009, https://www.rfc-editor.org/rfc/rfc5646.html
- IETF, *RFC 4647, Matching of Language Tags* (BCP 47), September 2006, https://www.rfc-editor.org/rfc/rfc4647.html
- Unicode Consortium, *UAX #9, Unicode Bidirectional Algorithm*, version 18.0.0 dated 2026-09-01, https://www.unicode.org/reports/tr9/tr9-52.html
- Google Search Central, *Localized versions of your pages*, last updated 2026-09-21, https://developers.google.com/search/docs/specialty/international/localized-versions
- Google Search Central, *Managing multi-regional and multilingual sites*, https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites
- W3C, *WCAG 2.2*, W3C Recommendation 12 December 2024, https://www.w3.org/TR/WCAG22/

The dated register with per-claim scope is in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Localization model](references/localization-model.md) | Choosing document-level, field-level or hybrid storage; modeling identity, fallback and completeness |
| [Translation workflow](references/translation-workflow.md) | Designing extraction, states, review, staleness detection and import validation |
| [URL, SEO and RTL](references/url-seo-rtl.md) | Choosing locale URLs, aligning hreflang/canonical/lang, and handling direction and mixed bidi content |
| [Failure modes](references/failure-modes.md) | Diagnosing wrong fallback, mixed language, stale or broken translations and RTL defects |
| [Sources](references/sources.md) | Checking which BCP 47, Unicode or W3C source supports a recommendation and recording review evidence |
