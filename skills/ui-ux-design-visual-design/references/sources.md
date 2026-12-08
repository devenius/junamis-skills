# Sources

## When to load this reference

Load when confirming a contrast threshold, a WCAG criterion, a CSS feature's behavior or a source date before citing it in a visual-design decision.

## What counts as a source here

Prefer, in order:

1. the WCAG Recommendation that defines the criterion;
2. W3C WAI understanding and technique documents for interpretation;
3. MDN for CSS and web-platform behavior;
4. the project's brand guidelines, design files and tokens for anything product-specific.

A remembered hex value, a mood board or an undated article is not evidence.

## Source register

Checked 2026-12-08.

| Source | URL | Version / date | Supports |
|---|---|---|---|
| WCAG 2.2 | https://www.w3.org/TR/WCAG22/ | W3C Recommendation, 12 December 2024 | Contrast (1.4.3, 1.4.6, 1.4.11), Use of Color (1.4.1), Text Spacing (1.4.12), Resize Text (1.4.4) |
| Understanding SC 1.4.3 Contrast (Minimum) | https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html | Updated 16 November 2026 | 4.5:1 / 3:1 rationale and large-text definition |
| MDN: `clamp()` | https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/clamp | Last modified 2026-11-12 | Fluid type with a legible minimum and 200% zoom note |
| MDN: Using CSS custom properties | https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties | Last modified 2026-08-27 | Carrying color roles as custom properties, `@property` typing |

## Normative versus advisory

- **Normative.** WCAG success criteria define accessibility conformance for a stated level. The target level is a project decision.
- **Advisory.** The Understanding documents explain intent and technique; MDN documents platform behavior. Neither replaces testing the real pair in the real state.
- **Project-specific.** Brand guidelines, typefaces, palettes, icon sets and themes are product decisions.

## Version statements used in this skill

- WCAG 2.2 first became a W3C Recommendation on 5 October 2023; the current edition is dated 12 December 2024. Contrast (Minimum) is AA; Non-text Contrast is AA; Contrast (Enhanced) is AAA.
- `clamp()`, `text-wrap: balance`, `oklch()`, `color-mix()`, `prefers-color-scheme`, `prefers-contrast` and forced-colors have version-dependent support. Check the support matrix.

The installed browsers, the actual fonts and the project's own brand assets win over any statement here.

## Maintenance note

Re-check this register when WCAG is revised, when a color or typography feature's support changes, or when brand assets change. Record the date of the check; do not update a claim from memory.
