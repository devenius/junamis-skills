---
name: frontend-internationalization
description: "Use when a web interface must support more than one language or locale: locale negotiation and persistence, message catalogs, pluralization, number/date/currency formatting, RTL layout, localized routing and metadata, or the translation review workflow. Framework- and library-neutral, with the project's installed i18n stack discovered first."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend internationalization

## Purpose and activation

Make a web interface work in the languages, scripts and locales the product supports, without concatenating translated fragments, formatting dates and numbers by hand, or breaking layout when text expands or reads right-to-left.

The deliverable is a locale model, a message and formatting strategy, a direction policy, a localized routing and metadata decision, a translation workflow, and evidence at the supported locales and viewports.

Activate when:

- a product adds a second locale or a locale switcher;
- translated strings overflow, clip, or read in the wrong direction;
- dates, numbers, currencies, plurals or relative times display incorrectly for a locale;
- the language is negotiated from a header, a URL, a cookie or the browser, and the choice is inconsistent;
- localized routes, `hreflang`, canonical URLs or `lang` attributes need review;
- a translation workflow must define keys, context, review, missing-key behavior and release checks.

Inspection is read-only: the user edits catalogs, routes and configuration, runs the localized build, and performs the language review. This skill defines the model and the checks, and reports only evidence actually produced.

## When not to use

- **Crawlability, canonicalization and `hreflang` strategy as an SEO question.** Use `frontend-seo`; this skill supplies the locale model it consumes.
- **General responsive layout, overflow and writing-mode mechanics.** Use `frontend-layout`; this skill owns locale-specific content and direction.
- **Accessibility audit of language changes, focus or screen-reader output.** Use `frontend-accessibility`; here the concern is the i18n behavior that must be accessible.
- **Route structure, history, guards and focus after navigation.** Use `frontend-navigation`; localized routing is the intersection.
- **Translating marketing copy, legal text or brand voice.** Use the content or localization owner; this skill defines the technical contract, not the wording.
- **Framework-specific router, rendering or data APIs.** Use `nextjs`, `react` or the detected framework skill; `vue`, `angular`, `svelte` and `solidjs` are ready, while `react-router` is planned.
- **Backend locale-aware storage, search or email.** Use the backend or email skill; this skill covers the browser-facing surface.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Stack | Framework and major, router, rendering model (SSR/SSG/client), bundler, TypeScript. |
| i18n library | Library and version, catalog format, message syntax (ICU or custom), interpolation, plural and rich-text support. |
| Locales | Source locale, supported locales, regional variants, fallback chain, pseudo-locale. |
| Negotiation | URL prefix or subdomain, cookie, `Accept-Language`, `navigator.languages`, account setting, and which wins. |
| Catalogs | File layout, namespaces, key naming, loading strategy, missing-key behavior, dead-key detection. |
| Formatting | `Intl` usage, time zone policy, currency source, unit and list formatting, server/client consistency. |
| Direction | Whether any supported locale is RTL, how `dir` is set, logical CSS adoption, bidi content handling. |
| Routing/metadata | Localized paths, `lang`, `hreflang`, canonical, sitemap, `Content-Language`, cache variation. |
| Workflow | Translation tool, who approves, when strings freeze, how context is supplied, regression checks. |
| Acceptance | Locales, routes, viewports, browsers and assistive technology in scope. |

Read the installed library documentation and the actual catalog files. Do not assume ICU syntax, a `t()` signature, a locale-routing convention or a fallback behavior from another project.

## Workflow

1. **Define the locale model.** Use BCP 47 tags (`en`, `en-GB`, `pt-BR`, `ar`, `he`, `hi`). Decide whether regional variants share a catalog and how fallback works (`pt-BR` → `pt` → source). Record the source locale and whether it is also a product locale.
2. **Choose negotiation and persistence.** Prefer a locale that is visible in the URL for shareable, crawlable pages. Let a signed-in preference override browser detection, and persist an explicit switch. Do not redirect solely by IP; offer a visible switch and remember the choice.
3. **Model messages, not sentences.** Store complete messages with named placeholders. Never concatenate translated fragments or build a sentence from translated words. Use the library's ICU MessageFormat or equivalent for plurals, selects and rich text.
4. **Format with `Intl`, not string math.** Use `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.PluralRules`, `Intl.ListFormat`, `Intl.RelativeTimeFormat` and `Intl.Collator` where they fit. Pass the locale and, for dates, an explicit time zone.
5. **Set language and direction at the root.** Put the resolved locale on `<html lang>` and the matching base direction on `dir`. Mark inline foreign-language text with its own `lang`; isolate user-generated bidirectional text rather than guessing.
6. **Make routing and metadata agree.** A localized URL renders the matching `lang`, title and metadata. Emit reciprocal `hreflang` links, a canonical URL and the right cache variation when the response depends on `Accept-Language`.
7. **Run the translation workflow.** Extract keys, supply context and screenshots, translate, review in product, validate placeholders and plural forms, and define what happens when a key is missing. Pseudo-localize before release to expose expansion and truncation.
8. **Verify the locale matrix.** Check the source locale and at least one long-text locale, one RTL locale and one non-Latin script. Exercise plural boundaries, dates across time zones, the switcher, deep links, back/forward and the missing-key path.

### Negotiation decision table

| Approach | Strength | Cost |
|---|---|---|
| Locale path prefix (`/fr/...`) | Shareable, crawlable, cache-friendly, easy to debug | Every link and redirect must preserve the prefix |
| Subdomain (`fr.example.com`) | Clear separation, independent caching | DNS/TLS and cookie scope complexity |
| Query parameter (`?lang=fr`) | Simple to add | Weak canonicalization, easy to lose on navigation, cache variation |
| Cookie or account only | Good for signed-in apps | Not shareable or crawlable; first paint may flash the wrong locale |
| `Accept-Language` only | No URL change | Shared caches need `Vary`; links cannot express locale |
| `navigator.languages` only | Client-side convenience | Unavailable during server rendering; hydration mismatch risk |

A common sound default is URL-visible locale for public pages plus a stored preference that overrides detection after an explicit choice.

### Message rules

- Keys are stable identifiers, not English sentences. Renaming a key is a code change; changing a value is a translation change.
- Placeholders are named, not positional, so translators can reorder them. Validate that every translation keeps the same placeholder set.
- Plurals use the locale's CLDR categories, not an `if (count === 1)` branch. English has `one` and `other`; other languages may have `zero`, `two`, `few` or `many`.
- Selects handle grammatical gender, formality or product variants where the language requires them.
- Rich text uses a structured message with allowed tags or components, not raw HTML assembled from translated fragments.
- Do not translate identifiers, code, URLs, API names or brand names unless the glossary says otherwise.
- Avoid embedding punctuation that changes with surrounding text; let the message own its punctuation.
- Keep messages short enough to survive expansion, but do not truncate meaning to fit a design.

## Correctness, accessibility, security and performance

**Correctness**

- One locale resolver, used by server rendering, client hydration and metadata. Two resolvers produce a flash of the wrong language or a hydration mismatch.
- `lang` must match the visible content. A page translated into German but marked `lang="en"` is mispronounced and mistranslated by assistive technology.
- Dates and times need an explicit time zone. Formatting in the server's zone and the browser's zone produces different strings for the same instant.
- Currency formatting needs a currency code (`EUR`, `JPY`), not a symbol guessed from the locale. Some locales place the symbol differently and some currencies have no minor unit.
- Plural rules operate on a number and can differ for ordinals. Use the right rule set for the message.
- Fallback is visible: a missing translation falling back to English may be acceptable for a dashboard and unacceptable for a legal notice. Mark the policy.
- Locale tags are validated against an allowlist. An unsupported tag must fall back predictably, not crash or render an empty page.

**Accessibility**

- Changing language updates `lang` so screen readers switch pronunciation; changing direction updates `dir` so reading order and punctuation are correct.
- A language switcher is a labeled control with the current language exposed, not an unlabeled flag icon.
- Translated labels expand. Controls, tabs, table headers and error messages must still fit at 200% text resize and at the narrowest supported width.
- Form errors and instructions are translated too; a translated form with English validation messages is incomplete.
- Do not rely on color, icon direction or position to convey meaning differently in RTL.
- After a locale switch, preserve focus and the current task; announce the change if it happens without a navigation.

**Security and privacy**

- Treat translation catalogs as reviewed code. A compromised or crowd-sourced catalog can inject markup or misleading instructions.
- Do not insert untrusted values into a message with an HTML-capable formatter without escaping. Rich-text messages need an allowlist of tags or components.
- Validate the locale URL segment against the supported set before using it in redirects, file paths or `hreflang`.
- Do not put personal data in URLs to preserve locale state; keep locale separate from identity.
- User-generated content can mix scripts. Use `dir="auto"` or bidi isolation for the content, not for the whole page.
- Cache variation must not serve one user's localized private page to another; locale is not the only dimension.

**Performance**

- Ship only the catalogs the route needs. Loading every locale on first paint inflates the bundle and delays interaction.
- Lazy-load a locale on switch, but keep the initial locale synchronous enough to avoid a flash.
- Cache catalogs with content hashes or a version; a stale catalog mixed with new code produces missing keys.
- `Intl` formatter construction is not free. Reuse formatters per locale and options instead of creating one per row.
- Server and client must use the same locale data. A Node runtime with limited ICU data and a browser with full data can format differently.
- Translation expansion increases text nodes and layout work; measure the localized build, not only the source locale.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Concatenated fragments | Word order is wrong in some languages; grammar breaks | Replace with one complete message and named placeholders |
| Hard-coded plural branch | "1 items" or a missing dual/few form | Use `Intl.PluralRules` or ICU plural syntax and test boundaries |
| Wrong or missing `lang` | Screen reader uses the wrong voice; browser translation misbehaves | Set `lang` on `<html>` and on inline foreign text |
| Missing `dir` | RTL text renders LTR with punctuation in the wrong place | Set `dir` from the locale; use logical CSS properties |
| Manual number/date formatting | Wrong separators, currency or time zone | Use `Intl` with explicit locale and time zone |
| Browser-only negotiation | Server HTML is English, client swaps to French | Resolve locale on the server or in a shared layer before render |
| Locale lost on navigation | Links drop the prefix; back returns to the default locale | Centralize localized link generation and test deep links |
| All locales in one bundle | Slow first load as locales grow | Split catalogs per locale and route |
| Missing key falls back silently | Untranslated English appears in a reviewed locale | Fail CI for missing required keys; show a visible placeholder in development |
| Catalog placeholder mismatch | Runtime error or a literal `{name}` | Validate placeholder parity during extraction and build |
| Machine translation shipped unreviewed | Tone, legal or safety errors | Require human review for user-facing and regulated content |
| `hreflang` points to a redirect or wrong locale | Search engines index the wrong page | Emit absolute, canonical, reciprocal URLs; verify with the SEO skill |
| RTL icons mirrored incorrectly | Logos or media controls point the wrong way | Mirror directional icons only; decide per icon |

If a locale, font, device or assistive-technology combination is unavailable, state which locales and viewports were actually checked and mark the rest unverified.

## Verification and completion criteria

- **Locale matrix:** the source locale, one expanding locale (for example German or Finnish), one RTL locale (Arabic or Hebrew) and one non-Latin script render correctly at the narrowest width and at 200% text resize.
- **Negotiation:** a first-time visitor, an explicit switcher choice, a returning visitor and a deep link all resolve to the expected locale; the choice persists without a flash.
- **Messages:** no concatenated sentences; placeholders match across locales; plural boundaries (0, 1, 2, 5, 11, 21, fractions where relevant) produce the right category.
- **Formatting:** numbers, currency, dates, times and relative times match the locale and the chosen time zone; server and client output agree.
- **Direction:** `<html lang>` and `dir` match the route; inline foreign text is marked; user-generated bidi text is isolated; layout uses logical properties.
- **Routing and metadata:** localized links keep the locale; `hreflang`, canonical and title agree with the rendered page; cache variation is correct.
- **Workflow:** missing keys are detected, pseudo-localization was run, and a native or fluent reviewer approved the release locale.
- **Evidence:** record the locales, routes, viewports, browsers and commands used. Do not claim a language review or a browser run that did not happen.

Complete when the locale model, catalog and formatting rules, direction policy, routing decision, translation workflow and missing-key behavior are documented, the locale matrix is exercised, and residual gaps are listed.

## Related first-party skills

- `frontend` — family context and cross-cutting interface rules.
- `frontend-layout` — overflow, reflow, logical properties and writing modes.
- `frontend-accessibility` — language changes, focus, names and assistive-technology evidence.
- `frontend-seo` — `hreflang`, canonicalization, localized sitemaps and crawlability.
- `frontend-navigation` — route model, links, history and focus after a locale switch.
- `frontend-performance` — bundle splitting, catalog loading and localized rendering cost.
- `frontend-testing` — locale matrix, visual regression and missing-key tests.
- `nextjs` and `react` — framework adaptations once the stack is known.
- `vue`, `angular`, `svelte`, `solidjs`; `react-router` (planned) — router and framework specifics; apply this skill's rules and record the gap when a named skill is unavailable.
- `html-css` — `lang`, `dir`, bidi and CSS fundamentals.
- `testing` — test strategy beyond running existing checks; `security` — catalog and markup trust boundaries.

Do not load every sibling; justify each by an artifact or check.

## External recommendations

None. Internationalization follows BCP 47, Unicode CLDR, the HTML language and direction rules, and the ECMAScript `Intl` APIs; the installed framework and i18n library documentation decides the integration. No translation vendor, message library or locale data package is assumed, bundled or required. First-party fallback: this skill, its references and `frontend-seo` for the search-facing side.

## Sources

- W3C Internationalization, *Localization vs. Internationalization*, first published 5 December 2005, https://www.w3.org/International/questions/qa-i18n — accessed 2026-12-08.
- W3C Internationalization, *Language tags in HTML and XML*, 3 March 2014, https://www.w3.org/International/articles/language-tags/ — accessed 2026-12-08.
- W3C Internationalization, *Declaring language in HTML*, last substantive update 23 June 2021, https://www.w3.org/International/questions/qa-html-language-declarations — accessed 2026-12-08.
- W3C Internationalization, *How to use Unicode controls for bidi text*, 23 February 2023, https://www.w3.org/International/questions/qa-bidi-unicode-controls — accessed 2026-12-08.
- WHATWG, *HTML Living Standard*: language and directionality, last updated 7 December 2026, https://html.spec.whatwg.org/multipage/dom.html — accessed 2026-12-08.
- Unicode CLDR, *Plural Rules*, https://cldr.unicode.org/index/cldr-spec/plural-rules — accessed 2026-12-08.
- MDN, *Intl.PluralRules*, *Intl.NumberFormat*, *Intl.DateTimeFormat* and *dir*, https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl — accessed 2026-12-08.
- RFC 5646, *Tags for Identifying Languages*, September 2009, https://www.rfc-editor.org/rfc/rfc5646.html — accessed 2026-12-08.
- RFC 9110, *HTTP Semantics*: `Accept-Language` and `Content-Language`, June 2022, https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-08.

The dated register with per-claim scope is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [i18n model](references/i18n.md) | Designing locale negotiation, catalogs, plural rules, formatting and RTL behavior |
| [Localized routing](references/localized-routing.md) | Choosing URL strategy, preserving locale in links, and aligning `lang`, `hreflang` and caching |
| [Translation workflow](references/translation-workflow.md) | Setting up extraction, context, review, missing-key handling and pseudo-localization |
| [Failure modes](references/failure-modes.md) | Diagnosing wrong plurals, broken RTL, lost locales, hydration mismatches or missing keys |
| [Sources](references/sources.md) | Checking the exact W3C, CLDR or `Intl` behavior behind a recommendation |
