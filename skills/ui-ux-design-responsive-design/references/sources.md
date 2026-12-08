# Sources

## When to load this reference

Load when confirming a WCAG criterion, a CSS feature's behavior or a source date before citing it in a responsive-design decision.

## What counts as a source here

Prefer, in order:

1. the WCAG Recommendation that defines the criterion;
2. MDN for CSS feature behavior and compatibility;
3. the project's support matrix, design file and tokens for anything product-specific.

A remembered breakpoint, an undated article or a device name is not evidence.

## Source register

Checked 2026-12-08.

| Source | URL | Version / date | Supports |
|---|---|---|---|
| WCAG 2.2 | https://www.w3.org/TR/WCAG22/ | W3C Recommendation, 12 December 2024 | Reflow (1.4.10), Resize Text (1.4.4), Orientation (1.3.4), Target Size (2.5.8), Text Spacing (1.4.12) |
| MDN: CSS media queries | https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries | Last modified 2025-12-16 | `@media`, features, range syntax |
| MDN: CSS container queries | https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries | Last modified 2026-07-08 | `container-type`, `@container`, container units |
| MDN: `clamp()` | https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/clamp | Last modified 2026-11-12 | Fluid type with min/preferred/max, accessibility note on max ≥ 2× min |
| MDN: `<meta name="viewport">` | https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport | Last modified 2026-09-23 | Viewport settings, zoom warning |

## Normative versus advisory

- **Normative.** WCAG success criteria define accessibility conformance for a stated level. The specific target version and level are project decisions.
- **Advisory.** MDN explains CSS behavior; it is authoritative for the platform but not a conformance standard. The `clamp()` accessibility note is advisory guidance tied to 1.4.4.
- **Project-specific.** The support matrix, minimum width, breakpoints and acceptance criteria are product decisions.

## Version statements used in this skill

- WCAG 2.2 first became a W3C Recommendation on 5 October 2023; the current edition is dated 12 December 2024. Reflow (1.4.10) is AA; Target Size (Minimum) (2.5.8) is new in 2.2 and AA; Orientation (1.3.4) is AA.
- Container queries, `clamp()`, range media-query syntax and `:has()` have version-dependent browser support. Check the project's matrix before relying on one.
- The viewport default behavior differs between browsers; the MDN viewport page documents the `width=device-width` recommendation and warns against disabling zoom.

The installed browsers and the project's own design source win over any statement here.

## Maintenance note

Re-check this register when WCAG is revised, when a CSS feature's support changes, or when the support matrix changes. Record the date of the check; do not update a claim from memory.
