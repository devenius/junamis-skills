# Sources

## When to load this reference

Load when confirming a token-format rule, an accessibility threshold or a source date before citing it in a design-system decision or a review.

## What counts as a source here

Prefer, in order:

1. the specification that defines the requirement (DTCG format module, WCAG Recommendation);
2. W3C WAI understanding and technique documents for interpretation;
3. MDN for web-platform behavior and support;
4. the project's own token files, design source, library docs and changelog for anything product-specific.

A remembered default, an undated blog post or a vendor screenshot is not evidence.

## Source register

Checked 2026-12-08.

| Source | URL | Version / date | Supports |
|---|---|---|---|
| Design Tokens Format Module | https://www.w3.org/community/reports/design-tokens/CG-FINAL-format-20251028/ | Final Community Group Report, 28 October 2025 | Token structure, `$value`, `$type`, groups, aliases, deprecation |
| Design Tokens Community Group | https://www.designtokens.org/ | Site, 2026 | Specification overview and tooling ecosystem |
| WCAG 2.2 | https://www.w3.org/TR/WCAG22/ | W3C Recommendation, 12 December 2024 | Contrast, reflow, non-text contrast, use of color |
| Understanding SC 1.4.3 Contrast (Minimum) | https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html | Updated 16 November 2026 | Interpreting the 4.5:1 / 3:1 thresholds |
| MDN: Using CSS custom properties | https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties | Last modified 2026-08-27 | `var()`, inheritance, `@property`, fallbacks |

## Normative versus advisory

- **Normative.** WCAG success criteria define accessibility conformance for a stated level. The DTCG format module defines the token interchange format and its conformance rules, but it is a Final Community Group Report, not a W3C Recommendation.
- **Advisory.** MDN and the WCAG Understanding documents explain behavior and technique. The DTCG homepage is documentation, not a specification.
- **Project-specific.** The token layering, naming convention, versioning policy and source of truth are product decisions. No external source can replace them.

## Version statements used in this skill

- The Design Tokens Format Module 2025.10 was published 28 October 2025 as a Final Community Group Report. It is explicitly not a W3C Standard. Tool support for its features varies; verify the installed toolchain.
- WCAG 2.2 first became a W3C Recommendation on 5 October 2023; the current edition is dated 12 December 2024. It extends 2.1 and adds, among others, 2.5.8 Target Size (Minimum) and 2.4.11 Focus Not Obscured (Minimum).
- CSS container queries and `clamp()` are widely available but their support level is a project decision; check the actual target browsers.

The installed toolchain and the project's own token source win over any statement here.

## Maintenance note

Re-check this register when the DTCG publishes a new module version, when WCAG is revised, or when the project's token toolchain changes. Record the date of the check; do not update a claim from memory.
