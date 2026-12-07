# CSS sources and evidence rules

## When to load this reference

Load when a cascade, layer, specificity, custom-property, color or logical-property decision depends on the exact specification edition or browser support, or when a review needs the source and date behind a version-dependent claim.

## Normative specifications

| Specification | Edition | Used for |
|---|---|---|
| [CSS Cascading and Inheritance Level 5](https://www.w3.org/TR/css-cascade-5/) | Candidate Recommendation Snapshot, 13 January 2022 | Origin and importance order, cascade layers, specificity, `!important` |
| [CSS Cascading and Inheritance Level 6](https://www.w3.org/TR/css-cascade-6/) | Working Draft, 6 September 2024 | `@scope` and scoping proximity; less stable |
| [CSS Custom Properties for Cascading Variables Level 1](https://www.w3.org/TR/css-variables-1/) | Candidate Recommendation Snapshot, 16 June 2022 | `var()`, fallback, invalid at computed-value time, inheritance |
| [CSS Properties and Values API Level 1](https://www.w3.org/TR/css-properties-values-api-1/) | Working Draft, 26 March 2024 | `@property`, syntax, inheritance and initial values |
| [Selectors Level 4](https://www.w3.org/TR/selectors-4/) | Working Draft, 22 January 2026 | `:where()`, `:is()`, `:not()`, `:has()`, `:nth-child(... of S)` |
| [CSS Nesting Module Level 1](https://www.w3.org/TR/css-nesting-1/) | Working Draft, 22 January 2026 | Nesting syntax and the specificity of `&` |
| [CSS Logical Properties and Values Level 1](https://www.w3.org/TR/css-logical-1/) | Working Draft, 4 December 2025 | Inline/block mapping, logical shorthands, writing modes |
| [CSS Color Module Level 4](https://www.w3.org/TR/css-color-4/) | Candidate Recommendation Draft, 7 December 2026 | Color syntax, `oklch()`, gamut mapping |
| [CSS Color Module Level 5](https://www.w3.org/TR/css-color-5/) | Working Draft, 4 December 2026 | `color-mix()`, `light-dark()`, relative color syntax |
| [Media Queries Level 5](https://www.w3.org/TR/mediaqueries-5/) | Working Draft, 19 February 2026 | `prefers-color-scheme`, `forced-colors`, range syntax |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | W3C Recommendation, 12 December 2024 | Contrast, focus appearance, non-text contrast |

A Working Draft is not a stable contract. A Candidate Recommendation can still change. The project's browser matrix, not the specification status, decides what may ship.

## Documentation and platform references

| Source | Date | Used for |
|---|---|---|
| [MDN CSS](https://developer.mozilla.org/en-US/docs/Web/CSS) | Last modified 24 November 2026 | Property and at-rule reference |
| [MDN cascade layers (`@layer`)](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer) | Last modified 20 April 2026 | Layer syntax, ordering and import examples |
| [MDN specificity](https://developer.mozilla.org/en-US/docs/Web/CSS/Specificity) | Last modified 22 September 2026 | Specificity calculation and `:where()`/`:is()` rules |
| [MDN using CSS custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties) | Last modified 27 August 2026 | `var()`, fallback and inheritance behavior |
| [MDN `@property`](https://developer.mozilla.org/en-US/docs/Web/CSS/@property) | Last modified 1 May 2026 | Registration syntax and animation use |
| [MDN logical properties](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values) | Last modified 18 November 2025 | Physical-to-logical mapping |
| [MDN `oklch()`](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/oklch) | Last modified 27 August 2026 | Perceptual color syntax and gamut notes |
| [MDN `:where()`](https://developer.mozilla.org/en-US/docs/Web/CSS/:where), [`light-dark()`](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark), [`color-scheme`](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme), [CSS nesting](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_nesting), [`@scope`](https://developer.mozilla.org/en-US/docs/Web/CSS/@scope), [`forced-colors`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) | Accessed 2026-12-07 | Zero specificity, theme switching, nesting, scoping and high contrast |
| [web.dev Learn CSS: the cascade](https://web.dev/learn/css/the-cascade/), [specificity](https://web.dev/learn/css/specificity/), [logical properties](https://web.dev/learn/css/logical-properties/) | Accessed 2026-12-07 | Teaching-level explanations and examples |

MDN dates are last-modified values recorded at authoring time; undated pages claim only the access date.

## Version-dependent feature map

| Feature | Normative reference | Verify before relying on it |
|---|---|---|
| Cascade layers | Cascade 5 | Layer order, unlayered normal priority, important reversal, `@import` placement |
| `@scope` | Cascade 6 | Support, proximity behavior, interaction with layers |
| `:where()`, `:is()`, `:has()`, nesting and `&` | Selectors 4 / Nesting 1 | Argument specificity, `:has()` support, parent specificity of `&` |
| `var()` and custom properties | Variables 1 | Fallback behavior and invalid-at-computed-value-time results |
| `@property` | Properties and Values API 1 | Registered syntax, `inherits`, required `initial-value`, animation |
| Logical properties | Logical 1 | Inline/block mapping per writing mode and shorthand support |
| `oklch()` | Color 4 | Gamut mapping, fallback color, forced-colors behavior |
| `color-mix()`, `light-dark()`, relative colors | Color 5 | Support, `color-scheme` requirement, fallback |
| `forced-colors` and system colors | Media Queries 5 | Whether custom colors and focus indicators survive |

## Evidence rules for version-dependent CSS

1. **Read the project matrix first.** Record the `browserslist` entry, support policy or oldest tested browser before naming a feature.
2. **Separate specification from support.** A feature can be specified, flagged, partially implemented, or implemented only for one syntax variant.
3. **Name the edition and date.** "Supported by modern browsers" is not evidence. Cite the page and the date checked.
4. **Check the exact construct.** `:is()` support does not prove `:has()`; `oklch()` support does not prove relative color syntax; `@layer` support does not prove `@scope`.
5. **Treat partial support as a decision.** If the used subset works in the target matrix, say which subset; otherwise provide a fallback.
6. **`@supports` tests declarations, not cascade semantics.** It can gate a property/value pair. It does not prove that an at-rule changes layer order or that a selector works everywhere.
7. **Provide a base path.** The page should render without the newer feature: base rules outside `@layer`, flat selectors, and a plain color before `oklch()` or `light-dark()`.
8. **Do not turn Baseline labels into guarantees.** A "widely available" label describes the platform at a point in time; the project may still support an older browser.
9. **Re-check living documents.** MDN and CSS Working Group drafts change; the dates here are an authoring baseline.

An unsupported at-rule or invalid selector is dropped, not applied as unlayered CSS. That is why critical base declarations must live outside `@layer`, `@scope` and nested blocks.

## Recording a support check

```text
Feature: @layer
Target: browserslist "defaults, not ie 11" (2026-12-07)
Source: MDN @layer (2026-04-20), checked 2026-12-07
Observed: layer order changes the winning declaration
Fallback: base stylesheet stays outside layers
Unverified: embedded webview not available
Decision: use, with the unlayered rule documented
```

An unverified row is useful evidence. A guessed version is not.

## What this skill does not source

- Grid, Flexbox, container queries and responsive typography: `html-css-layouts`.
- Transitions, keyframes, reduced motion and animation performance: `html-css-motion`.
- Document semantics, forms and accessible names: `html-css-html`.
- Full WCAG audits and assistive-technology matrices: `frontend-accessibility`.
- CSP policy design and injection defense outside CSS: `security-web-security` (planned).
- Visual-language decisions and bundler CSS configuration: `ui-ux-design` (planned) and the detected build skill.

## Sources

- W3C, CSS Cascading and Inheritance Level 5, Candidate Recommendation Snapshot 13 January 2022.
- W3C, CSS Cascading and Inheritance Level 6, Working Draft 6 September 2024.
- W3C, CSS Custom Properties for Cascading Variables Level 1, Candidate Recommendation Snapshot 16 June 2022.
- W3C, CSS Properties and Values API Level 1, Working Draft 26 March 2024.
- W3C, Selectors Level 4, Working Draft 22 January 2026.
- W3C, CSS Nesting Module Level 1, Working Draft 22 January 2026.
- W3C, CSS Logical Properties and Values Level 1, Working Draft 4 December 2025.
- W3C, CSS Color Module Level 4, Candidate Recommendation Draft 7 December 2026.
- W3C, CSS Color Module Level 5, Working Draft 4 December 2026.
- W3C, Media Queries Level 5, Working Draft 19 February 2026.
- W3C, WCAG 2.2, Recommendation 12 December 2024.
- MDN pages and web.dev Learn CSS lessons listed in the tables above.

All sources in this file were accessed on 2026-12-07.
