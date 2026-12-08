# Translation workflow

## When to load this reference

Load when introducing message extraction, choosing keys, preparing strings for translators, defining review and release gates, handling missing translations, or planning pseudo-localization and locale QA. Load before the first locale is handed to a translator.

## Roles and artifacts

| Artifact | Owner | Rule |
|---|---|---|
| Source strings | Product and engineering | Written in the source locale, complete sentences, stable keys |
| Key catalog | Engineering | Keys do not change when copy changes |
| Glossary | Product or localization lead | Product terms, brand names, do-not-translate list |
| Context | Engineering | Screenshot, route, component, character limit and meaning |
| Translation | Translator | Reviewed in the target locale, not word-for-word |
| Review | Fluent reviewer | Product, tone, legal and safety fit |
| Release catalog | Engineering | Validated, versioned, shipped with the build |

A translation tool does not replace a reviewer. Machine translation can accelerate a draft; it does not decide legal wording, safety instructions or brand voice.

## Key design

- Use namespaced keys that describe purpose, not current English copy: `account.security.changePassword.title`, not `change_your_password`.
- Keep one key per meaning. The same English word can need different translations for a noun and a verb, or for a button and a heading.
- Do not reuse a key across contexts merely because the source string is identical.
- Do not encode markup, plural forms or variables in the key.
- Avoid dynamic key construction that static extraction cannot see. If it is unavoidable, keep the set enumerable and tested.
- Delete dead keys, but only after confirming no route, email, test or external embed uses them.

## String authoring

- Write complete sentences with named placeholders: `"Delete {count} files?"`, not `"Delete " + count + " files?"`.
- Give translators the surrounding context: where it appears, what precedes it, character limits, whether it is a label, button, error or legal text.
- Avoid ambiguous abbreviations, idioms, humor and culture-specific examples that do not translate.
- Do not embed a variable inside a word if the language may need a different case or suffix. Let the message own the grammar.
- Do not split a sentence across components or lines. If a link sits inside a sentence, use a rich-text message with a named slot.
- Keep punctuation in the message, not concatenated around it.
- State whether leading/trailing whitespace, capitalization or sentence case matters.
- Provide a screenshot or route for any string whose meaning depends on placement.

## Plurals and variables

- Use the library's ICU plural or select syntax. Provide every category the message needs, with `other` mandatory.
- Keep placeholders identical across translations. A translation that drops `{name}` or adds `{total}` is a defect.
- Validate types: a number placeholder receives a number, a date placeholder receives a date, a currency placeholder receives a code and an amount.
- Do not pre-format a number into a string and pass it as a placeholder if the language needs to format it differently.
- Test zero, one, two, few, many and a fractional value where the language has those categories.
- For rich text, use a fixed set of tags or components and validate that translations do not introduce new ones.

## Extraction and build

1. Extract source messages into the catalog format the installed library expects.
2. Fail the build or open a review task for missing required keys; do not silently ship English.
3. Validate catalog syntax, duplicate keys, placeholder parity and plural categories.
4. Generate a pseudo-locale that expands strings and adds accents or brackets. Render the product in it to expose truncation and concatenation.
5. Bundle only the locales a route needs; version the catalogs with the code.
6. Record the source revision and the translation revision in the release artifact.

A catalog that parses is not necessarily complete. Add a coverage check per locale and per namespace, with an allowlist for intentionally untranslated content.

## Review in product

Reviewing a spreadsheet is not enough. Review the string in the interface:

- at the narrowest supported width and at 200% text resize;
- with the longest real translation, not the shortest;
- in context, including surrounding labels and error states;
- with a keyboard and a screen reader for language and direction changes;
- in the target script's font, not a fallback that hides glyph problems;
- for placeholders, numbers, dates, currency and plural forms;
- for tone, formality and product terminology against the glossary.

Record who reviewed, which locale, which routes and which build.

## Missing keys and fallback

Choose a policy per content class:

| Content class | Missing-key behavior |
|---|---|
| Navigation, buttons, labels | Fall back to the base language; count the gap; block release if the locale is marketed as complete |
| Errors and form validation | Fall back, but never show a key or an empty string |
| Legal, safety, medical, financial | Block release; fallback is not acceptable |
| Marketing and SEO metadata | Fall back or omit; do not publish a half-translated page as an alternate |
| Admin or internal tooling | Fall back and show a development marker |

In development, render a visible marker such as `⟦key⟧` so missing strings are obvious. In production, never render the raw key to a user.

## Machine translation and crowd-sourcing

- Machine translation may produce a draft, but a fluent reviewer must approve user-facing, regulated or safety-related content.
- Crowd-sourced translations need access control, review and a rollback path. An open catalog is an injection surface.
- Treat translated strings as code-reviewed content when they can contain markup or links.
- Keep provenance: who translated, when, from which source revision, and who approved.

## Release checklist

- [ ] Source strings are complete sentences with named placeholders.
- [ ] Every key has context and a screenshot or route.
- [ ] Catalogs parse and have no duplicate keys.
- [ ] Placeholder sets match the source in every locale.
- [ ] Plural categories are valid and boundary-tested.
- [ ] Required namespaces meet the coverage threshold.
- [ ] Pseudo-localization was rendered and reviewed.
- [ ] A fluent reviewer approved each marketed locale.
- [ ] Missing-key behavior matches the content class.
- [ ] The localized build was checked at narrow width, zoom and in RTL.
- [ ] `lang`, `dir`, titles and `hreflang` match the rendered content.
- [ ] The release records the catalog revisions.

## Sources

- W3C Internationalization, *Localization vs. Internationalization*, https://www.w3.org/International/questions/qa-i18n — accessed 2026-12-08.
- Unicode CLDR, *Plural Rules*, https://cldr.unicode.org/index/cldr-spec/plural-rules — accessed 2026-12-08.
- Unicode, *ICU MessageFormat* documentation, https://unicode-org.github.io/icu/userguide/format_parse/messages/ — accessed 2026-12-08.
- W3C Internationalization, *Language tags in HTML and XML*, https://www.w3.org/International/articles/language-tags/ — accessed 2026-12-08.
- W3C Internationalization, *Declaring language in HTML*, https://www.w3.org/International/questions/qa-html-language-declarations — accessed 2026-12-08.
