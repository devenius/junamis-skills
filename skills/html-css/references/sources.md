# Sources and evidence rules

## When to load this reference

Load when checking whether a technical claim is current, when a browser-support question decides the approach, or when a review needs the exact edition and date behind the family's guidance.

## Primary standards

| Source | Edition / date | Used for |
|---|---|---|
| WHATWG HTML Living Standard | Living Standard, last updated 5 December 2026 | Elements, attributes, forms, parsing, focus and interactive behavior |
| W3C WCAG 2.2 | W3C Recommendation 12 December 2024 | Accessibility success criteria and conformance language |
| W3C WAI, How to Meet WCAG 2.2 | Updated 22 September 2025 | Techniques and quick-reference mapping |
| W3C CSS Cascading and Inheritance Level 5 | Candidate Recommendation Snapshot 13 January 2022 | Cascade layers, specificity context and important declarations |
| W3C CSS Containment Module Level 3 | Working Draft 18 August 2022 | Container queries and containment |
| W3C CSS Grid Layout Module Level 2 | Candidate Recommendation Draft 26 March 2025 | Grid and subgrid |
| W3C CSS Logical Properties and Values Level 1 | Working Draft 4 December 2025 | Inline/block mapping and writing modes |
| W3C CSS Color Module Level 5 | Working Draft 4 December 2026 | `oklch()`, `color-mix()`, relative colors |
| W3C Media Queries Level 5 | Working Draft 19 February 2026 | `prefers-reduced-motion`, range syntax |
| W3C CSS Transitions Level 2 / Animations Level 2 | Working Drafts 4 February 2026 / 2 June 2023 | Transition and animation behavior |
| W3C CSS View Transitions Level 1 | Candidate Recommendation Draft 28 March 2024 | Same-document and cross-document transitions |
| W3C CSS Scroll-driven Animations Level 1 | Working Draft 6 June 2023 | Scroll and view timelines |

A Working Draft is not a stable contract. Check the feature against the project's browser matrix and the current specification before relying on it.

## Documentation checked

- MDN HTML landing page, last modified 11 September 2026, accessed 2026-12-07.
- MDN CSS landing page, last modified 24 November 2026, accessed 2026-12-07.
- MDN `@layer`, last modified 20 April 2026; `@property`, 1 May 2026; specificity, 22 September 2026.
- MDN container queries, last modified 8 July 2026; `container-type`, 10 November 2026.
- MDN Grid layout, 5 October 2026; Flexbox, 5 October 2026; subgrid, accessed 2026-12-07.
- MDN `prefers-reduced-motion`, last modified 10 June 2026; `@starting-style`, 12 November 2026; `transition-behavior`, 20 April 2026.
- MDN `clamp()`, last modified 12 November 2026; `oklch()`, 27 August 2026; View Transition API, 28 September 2026.
- MDN form, 14 October 2026; `input`, 5 November 2026; `dialog`, 10 November 2026; autocomplete, 27 August 2026; constraint validation, 14 October 2026.

## Evidence rules

1. **Name the edition and date.** "Per WCAG" is not evidence. State the version and success criterion.
2. **Separate specification from support.** A feature in a specification may be unsupported, partially supported or behind a flag. Support is a property of the browser matrix, not of the spec.
3. **Do not invent versions or dates.** If a page or tool was not opened, say "not checked" rather than supplying a plausible date.
4. **Do not turn Baseline labels into guarantees.** A "widely available" label describes the web platform at a point in time; the project may still support an older browser.
5. **Prefer the primary source.** Use MDN and browser documentation to explain and verify; use the specification for normative behavior.
6. **Record the check.** For a support decision, name the browser/version and the result of the actual test or compatibility lookup.
7. **Re-check before quoting.** Living Standards and MDN change. The dates above are the authoring baseline, not a permanent claim.

## Version-dependent feature map

| Feature | Decision to verify |
|---|---|
| Cascade layers (`@layer`) | Layer ordering, third-party imports, and `!important` reversal |
| Container queries (`@container`) | Query container sizing, named containers, unit support |
| `:has()` | Whether a fallback is needed for the oldest supported browser |
| Subgrid | Nested grid alignment; fallback without subgrid |
| `oklch()` / `color-mix()` | Color interpolation, gamut mapping, forced-colors behavior |
| `@property` | Registered syntax, inheritance, initial values |
| `@starting-style` / `allow-discrete` | Entry/exit animation of `display` and overlay elements |
| View transitions | Same-document and cross-document support; reduced-motion path |
| Scroll-driven animations | Timeline support and reduced-motion path |

## Sources

The editions and dates in the tables above were read on 2026-12-07. Re-open the source before making a new claim.
