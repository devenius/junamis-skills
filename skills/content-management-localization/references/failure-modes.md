# Failure modes and diagnostics

## Fallback

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| English appears on a French page with no marker | Missing translation falls back silently | Served locale debug header; field completeness | Mark fallback text with `lang`, decide per-field policy |
| Resolver loops or errors | Fallback graph has a cycle or no default | Print the chain for each locale | Validate as an acyclic graph; define a terminal default |
| `zh-Hant-TW` shows Simplified | Truncation dropped script before region | Trace the lookup steps | Keep script before region; add explicit overrides |
| `es-AR` shows nothing though `es` exists | Region truncation not implemented or chain misconfigured | The chain for `es-AR` | Implement RFC 4647 lookup plus overrides |
| Two rows for the same locale | `en`, `EN`, `en_US`, `en-US` treated as distinct | Distinct locale values in the store | Canonicalize and validate against an allowlist |

## Content and workflow

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| Half the page translated | Completeness measured by row, not required fields | Per-field status | Completeness gate; required-field policy |
| Old translation publishes after source edit | No source revision/hash | Compare translation source ref to current source | Mark outdated and block or warn |
| Placeholder renders literally or crashes | Translator dropped or renamed `{name}` | Placeholder parity on import | Validate on import and build |
| Rich text links break | Export lost markup or block references | Round-trip diff | Choose a fidelity-preserving format; sanitize on import |
| Translation set splits | Item duplicated or translation link lost | Translation-set membership | Link by stable content ID; repair duplicates |
| Wrong locale in search | Shared index/analyzer or missing filter | Search query and analyzer | Per-locale index or filter |
| Draft in another locale leaks | List query filters published but not locale | API response per locale | Filter both; add a test |

## URLs and SEO

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| Translations not indexed | Canonical points to source | Page canonical | Self-referencing canonical per locale |
| `hreflang` ignored | Missing return links or invalid codes | Parse the alternate set on all pages | Generate reciprocal sets from one source |
| Wrong page for a region | No `x-default` or no generic language page | Alternate set | Add `x-default` and a sensible fallback |
| Users stuck in one language | IP or header auto-redirect | Redirect rules | Remove automatic redirect; offer a switcher |
| Locale lost on navigation | Links do not preserve the prefix | Crawl a few links | Central link helper that keeps the locale |
| Duplicate indexed pages | Fallback served at many locale URLs | Index and canonical | `noindex` or canonical the fallback deliberately |
| Stale locale URL after slug change | Renamed translated slug without redirect | Old URL status | 301 to the new URL |

## Direction and rendering

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| RTL page still LTR | Only CSS `direction` set, or no `dir` | Rendered HTML | `dir="rtl"` on `html` with `lang` |
| Punctuation in the wrong place | Mixed-direction run not isolated | The specific string | `<bdi>`, `dir="auto"` or Unicode isolates |
| Layout breaks in RTL | Physical left/right CSS | Stylesheet | Logical properties |
| Icons point the wrong way | Everything mirrored | Icon set | Mirror only directional icons |
| English UI labels inside RTL | `lang` not updated | Attributes | Set `lang` per content |
| Text clipped or overlapping | Fixed widths and no RTL font metrics | Narrow width and 200% resize | Flexible layout; test real translations |
| Wrong glyphs or missing marks | Font lacks script coverage | Font stack | Script-capable fonts; check shaping |

## Media

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| English screenshot on an Arabic page | Media shared unconditionally | Media policy | Locale-specific assets where text is embedded |
| Alt text in the wrong language | Alt not localized | Field policy | Localize alt text and captions |
| Captions missing for translated video | Transcript not localized | Media metadata | Translate captions/transcripts |

## Reporting

When a locale, translator, font, reviewer or crawl cannot be obtained, record:

- what was inspected and what was assumed;
- which locales and content types are unverified;
- what evidence would be needed;
- what fallback or workaround is in place.

Do not claim a translation review, browser check or crawl that did not happen.
