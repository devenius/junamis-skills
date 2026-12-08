# Internationalization failure modes

## When to load this reference

Load when translated text is wrong, missing, clipped or in the wrong language; when plurals, numbers or dates are wrong; when RTL layout or mixed-direction text breaks; or when server and client disagree about the locale. Load during diagnosis before editing catalog values.

## Triage order

| Order | Check | Evidence |
|---|---|---|
| 1 | Which locale did the page resolve, and from where? | URL, cookie, account, `Accept-Language`, `navigator.languages`, server logs |
| 2 | Does `<html lang>` match the rendered text? | DOM and accessibility tree |
| 3 | Is the message complete or assembled from fragments? | Catalog source and component code |
| 4 | Are the placeholders and plural categories valid? | Extraction/validation report |
| 5 | Is formatting using `Intl` with an explicit locale and time zone? | Formatter call sites |
| 6 | Does direction match the locale, and is mixed-direction text isolated? | `dir`, computed styles, bidi runs |
| 7 | Do server and client produce the same output? | SSR HTML versus hydrated DOM |

## Wrong language or lost locale

| Symptom | Likely cause | Recovery |
|---|---|---|
| Page starts in English then swaps | Locale resolved only on the client | Resolve before render or accept a deliberate client-only model |
| Language flips after clicking a link | Link generator drops the locale prefix | Centralize localized href construction |
| Back button returns to the default locale | Locale stored only in memory | Persist the explicit choice; include it in history state or URL |
| User in Germany sees German after choosing English | IP-based redirect or browser detection overrides the saved choice | Make explicit choice win; stop IP-only redirects |
| CDN serves French to an English reader | Header negotiation without `Vary` or a locale URL | Add `Vary: Accept-Language` or move locale into the URL |
| Hreflang points to a redirect | Alternate URL is not canonical | Point to the final 200 URL; verify reciprocity |
| Unsupported locale shows an empty page | Locale segment not validated or no fallback | Validate against the allowlist and fall back predictably |

## Hydration and rendering mismatch

- A server-rendered date formatted in the server's time zone differs from the client's time zone. Pass an explicit time zone or render a stable format and localize after hydration with a deliberate strategy.
- A client-only `navigator.languages` choice changes text after hydration. Resolve the locale on the server from URL or cookie, or accept a non-hydrated client shell.
- `Intl` output can differ if the server's ICU data is smaller than the browser's. Test the production runtime.
- Random or time-dependent text (relative timestamps, "just now") can differ between render passes. Compute once on the server or suppress hydration warnings for that node.
- A locale cookie set after the HTML response cannot change the already-rendered document. Set it before the next request or use a URL.

## Plural and grammar defects

| Symptom | Cause | Recovery |
|---|---|---|
| "1 items" | Hard-coded singular/plural branch | Use ICU plural or `Intl.PluralRules` |
| Missing dual/few form | Source-language categories assumed | Add the categories the target language requires |
| Wrong word order | Sentence assembled from fragments | One complete message with named placeholders |
| Literal `{name}` appears | Placeholder mismatch or wrong interpolation API | Validate placeholder parity; fix the call signature |
| Number looks translated but separators are wrong | Manual formatting or runtime default locale | Use `Intl.NumberFormat` with the locale |
| Currency symbol in the wrong place | Symbol concatenated manually | Use `style: 'currency'` with the currency code |
| Ordinal is wrong | Cardinal plural rules used for ordinals | Use ordinal rules or a dedicated message |
| Gender agreement wrong | No select for grammatical gender | Add a select or rewrite the message to avoid agreement |

Do not "fix" a plural by adding an English exception. The category set belongs to the target language.

## Formatting defects

- A date shifts by a day for users west of the server. The value is an instant formatted in different zones; choose a date-only representation or an explicit zone.
- `toLocaleString()` without a locale uses the runtime default, which differs between server and browser.
- A currency is inferred from the locale; a French locale does not imply euros.
- A percentage is multiplied twice or formatted without `style: 'percent'`.
- A list is joined with `", "` and `" and "` manually; use `Intl.ListFormat`.
- A phone number or postal address is reformatted with a locale pattern that does not apply.
- A relative time says "in 1 days" because the unit was not pluralized by the formatter.
- Formatter construction inside a large list causes measurable render cost.

## RTL and bidi defects

| Symptom | Cause | Recovery |
|---|---|---|
| Whole page stays LTR | `dir` missing on `<html>` or overwritten by a component | Set base direction from the locale at the root |
| Punctuation jumps to the wrong side | Mixed-direction run without isolation | Wrap the run in `<bdi>` or `dir="ltr"` |
| Phone number displays backward | Neutral characters resolved by the surrounding RTL context | Isolate the number with `dir="ltr"` |
| Icons point the wrong way | Directional icons not mirrored, or all icons mirrored | Mirror directional icons only |
| Layout uses physical margins | `margin-left`, `left`, `text-align: left` | Replace with logical properties |
| User content flips the page | Page direction derived from user text | Use `dir="auto"` on the content, not the document |
| Invisible characters appear in diffs | Manual bidi control characters in source strings | Prefer markup/isolation; remove unnecessary controls |
| RTL looks fine with English text | Only `dir="rtl"` was tested, not a real Arabic/Hebrew translation | Test with a real locale and its fonts |

## Missing keys and catalog defects

- A missing key falls back to English without a warning. Add coverage checks for required namespaces.
- A raw key is rendered in production. Add a production-safe fallback and a development marker.
- Two keys share the same value but different meaning, and a translator merges them. Split the keys.
- A key is renamed in code but not in the catalogs. Run extraction and a key-usage check.
- A translation adds markup or a link that the renderer does not allow. Validate rich-text tags and components.
- A stale catalog is served with a new build. Version catalogs with the bundle and invalidate the cache.
- A locale bundle is loaded for every user. Split by locale and route.

## Expansion and layout defects

- A button fits English and clips German. Remove fixed widths, allow wrapping or shorten the message with a reviewed alternative.
- A tab bar overflows in a long-text locale. Test the longest translation at the narrowest width and at 200% zoom.
- A table header wraps into an unreadable column. Allow wrapping or abbreviate with a tooltip and accessible name.
- A translated error message pushes the submit button off-screen. Reserve space and test the error state.
- A font lacks glyphs for the script. Add a script-appropriate fallback and verify rendering.

## Stop conditions

Stop and report a blocker when:

- the supported locale set or source locale cannot be established;
- the installed i18n library's message syntax or fallback behavior is unknown;
- a required locale has no fluent reviewer and the content is legal, safety-related or regulated;
- the only fix is to concatenate fragments, hide overflow or remove translated content;
- the locale cannot be tested because fonts, data or a device are unavailable.

State the locales, routes, viewports and commands actually checked. A source-locale screenshot is not evidence that the RTL or long-text locale works.

## Sources

- W3C Internationalization, *Localization vs. Internationalization*, https://www.w3.org/International/questions/qa-i18n — accessed 2026-12-08.
- W3C Internationalization, *How to use Unicode controls for bidi text*, https://www.w3.org/International/questions/qa-bidi-unicode-controls — accessed 2026-12-08.
- WHATWG, *HTML Living Standard*: directionality, https://html.spec.whatwg.org/multipage/dom.html — accessed 2026-12-08.
- Unicode CLDR, *Plural Rules*, https://cldr.unicode.org/index/cldr-spec/plural-rules — accessed 2026-12-08.
- MDN, *Intl.PluralRules*, *Intl.NumberFormat*, *Intl.DateTimeFormat*, https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl — accessed 2026-12-08.
