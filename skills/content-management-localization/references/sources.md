# Sources and version notes

Check date: 2026-12-09. URLs were opened or surfaced through search on that date. Standards are reference targets: confirm the current edition before quoting.

| Claim | Source | Version/date | Scope and caution |
|---|---|---|---|
| Separate internationalization (design for localization) from localization (adapt to a locale) | W3C i18n, *Localization vs. Internationalization* | Living article, accessed 2026-12-09 | Terminology and practice, not a normative requirement. |
| Use BCP 47 language tags for locales | RFC 5646 | September 2009 | Tags identify languages/scripts/regions; locale identifiers also carry formatting preferences. |
| Resolve fallback by progressive truncation from the right, with an application-defined default | RFC 4647 (lookup) | September 2006 | The RFC describes matching, not a complete application procedure; the application must define its default. |
| Use `lang` for language and `dir` for base direction; do not assume one implies the other | W3C i18n, *Structural markup and right-to-left text in HTML* | Living article, accessed 2026-12-09 | Also see *Declaring language in HTML*. |
| Order mixed-direction text with the Unicode Bidirectional Algorithm and isolate embedded runs | UAX #9 | Version 18.0.0, 2026-09-01 | Implementation-level algorithm; higher-level protocols (base direction, isolates) still matter. |
| Give each language version its own URL; use reciprocal hreflang; avoid auto-redirects | Google Search Central, *Localized versions of your pages* and *Managing multi-regional and multilingual sites* | Localized versions last updated 2026-09-21; multi-regional page accessed 2026-12-09 | Google-specific search guidance, not a general standard. Other engines may differ. |
| hreflang uses ISO 639-1 language and optional ISO 3166-1 Alpha 2 region; `x-default` for unmatched users | Google Search Central, *Localized versions of your pages* | Last updated 2026-09-21 | Google's supported code list; BCP 47 is broader. |
| Mark language changes and provide accessible controls | W3C WCAG 2.2 | Recommendation 2024-12-12 | Success criteria 3.1.1/3.1.2 language; other criteria apply to controls and resize. |

## Related first-party sources

- `frontend-internationalization` covers message catalogs, `Intl`, locale negotiation and UI direction.
- `content-management-modeling` covers schema, identity and references.
- `content-management-editorial-workflow` covers review roles, preview, scheduling and releases.
- `content-management-migration` covers moving translation sets and locale URLs.
- `frontend-seo` covers canonicalization and crawlability beyond the locale policy.

## Review notes

- The W3C articles are living documents; check them again if an exact statement matters.
- UAX #9 has a version number tied to Unicode; cite the version used.
- Google's hreflang guidance is search-engine specific and may change; verify before relying on code support.
- No translation vendor, TMS or CMS product is endorsed. Platform-specific behavior must be verified against the deployed version.
- External skill content was not copied or bundled. No external skill is recommended for this capability.
