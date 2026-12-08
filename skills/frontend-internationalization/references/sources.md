# Internationalization sources

## When to load this reference

Load when checking the exact language-tag, bidi, plural or formatting rule behind a recommendation, recording which locale evidence was reviewed, or separating a normative requirement from a product decision.

## Source register

| Source | Supports in this skill | Version or date | Checked |
|---|---|---|---|
| [W3C i18n: Localization vs. Internationalization](https://www.w3.org/International/questions/qa-i18n) | Definitions, scope of localization and internationalization | First published 5 December 2005 | 2026-12-08 |
| [W3C i18n: Language tags in HTML and XML](https://www.w3.org/International/articles/language-tags/) | BCP 47 structure, language/region/script subtags | 3 March 2014 | 2026-12-08 |
| [W3C i18n: Declaring language in HTML](https://www.w3.org/International/questions/qa-html-language-declarations) | `lang` on the root and inline text, fallback | Last substantive update 23 June 2021 | 2026-12-08 |
| [W3C i18n: Unicode controls for bidi text](https://www.w3.org/International/questions/qa-bidi-unicode-controls) | Isolation, embedding and when not to use controls | 23 February 2023 | 2026-12-08 |
| [WHATWG HTML: language and directionality](https://html.spec.whatwg.org/multipage/dom.html) | `lang`, `dir`, `auto`, inheritance, bidi algorithm | Living Standard, updated 7 December 2026 | 2026-12-08 |
| [Unicode CLDR: Plural Rules](https://cldr.unicode.org/index/cldr-spec/plural-rules) | Plural categories and language variation | Current CLDR spec | 2026-12-08 |
| [ICU: MessageFormat](https://unicode-org.github.io/icu/userguide/format_parse/messages/) | Placeholders, plural, select, rich text | Current ICU user guide | 2026-12-08 |
| [MDN: Intl](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl) | `PluralRules`, `NumberFormat`, `DateTimeFormat`, `ListFormat`, `RelativeTimeFormat`, `Collator`, `Segmenter` | Current browser/runtime docs | 2026-12-08 |
| [MDN: dir](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/dir) | `ltr`, `rtl`, `auto`, inheritance | Current docs | 2026-12-08 |
| [RFC 5646](https://www.rfc-editor.org/rfc/rfc5646.html) | Language tag syntax and registry | September 2009 | 2026-12-08 |
| [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) | `Accept-Language`, `Content-Language`, `Vary` | June 2022 | 2026-12-08 |
| [MDN: Accept-Language](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Accept-Language) | Header syntax, quality values, negotiation | Current docs | 2026-12-08 |

## Normative versus advisory

- **Normative.** BCP 47 defines valid language tags. HTML defines `lang` and `dir` behavior. RFC 9110 defines `Accept-Language`, `Content-Language` and `Vary`. CLDR defines plural categories for a locale. WCAG 2.2 SC 3.1.1 and 3.1.2 require the page language and language changes to be programmatically determinable; `frontend-accessibility` owns the conformance claim.
- **Advisory.** W3C i18n articles and MDN explain technique and browser behavior. They are authoritative enough to guide implementation but do not create a product obligation by themselves.
- **Product-specific.** Supported locales, fallback policy, currency, time zone, translation review and whether a locale is "complete" are product decisions. No external source can supply them.

Do not upgrade an advisory recommendation into a conformance requirement without the project's target standard or an owner decision.

## Version statements used in this skill

- **BCP 47 is the language-tag syntax.** A tag can include language, script, region and variants (`zh-Hant-TW`). Do not invent private forms such as `en_EU`.
- **`dir="auto"` uses the first strong directional character, skipping certain elements.** It is appropriate for unknown user content, not as a replacement for a known page direction.
- **CLDR plural categories are `zero`, `one`, `two`, `few`, `many`, `other`; `other` is required.** Not every language uses every category.
- **`Intl.PluralRules` and the other `Intl` formatters depend on the runtime's locale data.** A stripped ICU build can fall back without an obvious error.
- **`Intl.DateTimeFormat` formats an instant in a time zone.** A date-only value needs a different representation to avoid a day shift.
- **`Accept-Language` is a preference, not an instruction.** The server chooses among supported locales and should not promise a language it cannot render.
- **`hreflang` values are language tags and the URLs must be canonical, reciprocal and live.** The search-engine interpretation belongs to `frontend-seo`.

## Evidence to record

| Claim | Evidence |
|---|---|
| Locale resolution works | First visit, explicit switch, return visit and deep link results |
| `lang`/`dir` are correct | Rendered HTML, accessibility tree, one inline foreign-language string |
| Plurals are correct | Boundary values for each supported language |
| Formatting is correct | Number, currency, date, time zone and relative time output |
| RTL works | Real RTL translation, mixed-direction content, mirrored icons, logical properties |
| Catalogs are complete | Extraction report, placeholder parity, coverage per namespace |
| Translation was reviewed | Reviewer, locale, routes and build revision |
| Server and client agree | SSR output compared with hydrated DOM |

## What this reference does not source

- Crawlability, canonicalization and sitemap policy: `frontend-seo`.
- Responsive layout and overflow mechanics: `frontend-layout`.
- Accessibility conformance and assistive-technology testing: `frontend-accessibility`.
- Route structure, history and focus after navigation: `frontend-navigation`.
- Framework router and rendering APIs: `nextjs`, `react`, and planned framework skills.
- Translation vendor contracts and legal review: the content or localization owner.

## Maintenance note

Re-check when a supported locale changes, when the i18n library or its message syntax changes, when the runtime's ICU data changes, or when CLDR plural rules are revised. Update the locale matrix and the check date; do not update a language claim from memory.

## Sources

- W3C Internationalization, *Localization vs. Internationalization* (2005); *Language tags in HTML and XML* (2014); *Declaring language in HTML* (2021); *Unicode controls for bidi text* (2023), https://www.w3.org/International/ — accessed 2026-12-08.
- WHATWG, *HTML Living Standard*, language and directionality, https://html.spec.whatwg.org/multipage/dom.html — accessed 2026-12-08.
- Unicode CLDR, *Plural Rules*, https://cldr.unicode.org/index/cldr-spec/plural-rules — accessed 2026-12-08.
- Unicode, *ICU MessageFormat*, https://unicode-org.github.io/icu/userguide/format_parse/messages/ — accessed 2026-12-08.
- MDN, *Intl* and *dir*, https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl — accessed 2026-12-08.
- RFC 5646 (September 2009) and RFC 9110 (June 2022), https://www.rfc-editor.org/ — accessed 2026-12-08.
