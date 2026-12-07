# Layout sources and evidence rules

## When to load this reference

Load when a layout recommendation depends on a specification edition, a browser feature, a Baseline status or an accessibility criterion, or when you need to record where a claim came from.

## Evidence rules

- Cite the specification or vendor documentation and the date you checked it. An undated blog post is not evidence for support.
- Distinguish the specification level from the implementation. A feature may be in a Working Draft and still ship; a Candidate Recommendation may still have gaps.
- Check the declared browser matrix, not the authoring machine. `browserslist`, the support policy and analytics are the inputs.
- Use `@supports` for progressive enhancement, not as a substitute for testing the fallback.
- Record the exact browser and version used for a manual check. "Works in Chrome" is not a version claim.
- Do not invent support percentages or performance numbers. If a measurement was not taken, say so.

## Source map

| Topic | Primary source | Use |
|---|---|---|
| HTML structure and semantics | WHATWG HTML Living Standard | Elements, content models, interactive behavior. |
| Grid | W3C CSS Grid Layout Module Level 2; MDN | Track sizing, placement, subgrid, alignment. |
| Flexbox | W3C CSS Flexible Box Layout Module Level 1; MDN | Flex basis, grow/shrink, wrapping, alignment. |
| Containment and container queries | W3C CSS Containment Module Level 3; MDN | `container-type`, `@container`, query units. |
| Sizing | W3C CSS Sizing Module Level 3; MDN | Intrinsic sizes, `min-content`, `fit-content()`, `minmax()`. |
| Values and math | W3C CSS Values and Units Module Level 4; MDN | `clamp()`, `min()`, `max()`, relative units. |
| Logical properties | W3C CSS Logical Properties and Values Level 1; MDN | `inline-size`, `margin-inline`, writing-mode behavior. |
| Media queries | W3C Media Queries Level 4/5; MDN | Range syntax, `prefers-*`, viewport units. |
| Reflow and text resize | W3C WCAG 2.2, SC 1.4.4 and 1.4.10 | 200% resize, 320 CSS px reflow. |
| Text spacing | W3C WCAG 2.2, SC 1.4.12 | Line-height, spacing overrides, clipping. |
| Support status | MDN browser compatibility tables; web.dev Baseline | Whether a feature is safe for the matrix. |

## Version-dependent features

The following often need an explicit support decision and a fallback:

- Container queries and container query units.
- `subgrid`.
- `:has()`.
- `text-wrap: balance` and `text-wrap: pretty`.
- `dvh`, `svh`, `lvh` and the small/large viewport units.
- `@starting-style` and view transitions.
- `content-visibility`.
- Range syntax in media queries.
- `overflow: clip`.

For each, record the oldest supported browser in the matrix and the fallback. If the fallback is "the layout is still usable but less polished", say that rather than implying parity.

## Citation format

Use a short bullet with the publisher, title, edition or date, and an access date:

```text
- W3C, CSS Grid Layout Module Level 2, Candidate Recommendation Draft 26 March 2025, accessed 2026-12-07.
```

For a manual browser check:

```text
- Chromium 142 on Linux, 320 CSS px and 200% zoom, checked 2026-12-07; Firefox and Safari not exercised.
```

## Sources

- WHATWG, *HTML Living Standard*, last updated 5 December 2026, accessed 2026-12-07: https://html.spec.whatwg.org/
- W3C, *CSS Grid Layout Module Level 2*, Candidate Recommendation Draft 26 March 2025, accessed 2026-12-07: https://www.w3.org/TR/css-grid-2/
- W3C, *CSS Flexible Box Layout Module Level 1*, Candidate Recommendation Snapshot 19 November 2018, accessed 2026-12-07: https://www.w3.org/TR/css-flexbox-1/
- W3C, *CSS Containment Module Level 3*, Working Draft 18 August 2022, accessed 2026-12-07: https://www.w3.org/TR/css-contain-3/
- W3C, *CSS Sizing Module Level 3*, Working Draft 17 December 2021, accessed 2026-12-07: https://www.w3.org/TR/css-sizing-3/
- W3C, *CSS Values and Units Module Level 4*, Working Draft 27 March 2024, accessed 2026-12-07: https://www.w3.org/TR/css-values-4/
- W3C, *CSS Logical Properties and Values Level 1*, Editor's Draft, accessed 2026-12-07: https://www.w3.org/TR/css-logical-1/
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, Recommendation 12 December 2024, accessed 2026-12-07: https://www.w3.org/TR/WCAG22/
- MDN Web Docs, *CSS layout*, last modified 18 November 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_layout
