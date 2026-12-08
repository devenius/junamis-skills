# Layout sources

## When to load this reference

Load when confirming which standard or article supports a layout rule, recording the evidence behind a review, or checking whether a version-dependent CSS feature is safe for the project's support matrix. Load before citing a rule in a report.

## What counts as a source here

A usable source names the document, a publication or modification date, and a stable URL. Prefer, in order:

1. the W3C Recommendation or Working Draft that defines the requirement;
2. MDN for browser behavior, syntax and compatibility notes;
3. web.dev or another maintained publisher for practice, clearly separated from normative requirements;
4. the project's own design tokens, support matrix and test evidence for anything specific to the product.

A blog post without a date, a screenshot without a viewport, or a remembered browser behavior is not evidence.

## Source register

| Source | Supports in this skill | Date |
|---|---|---|
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Reflow, resize text, text spacing, focus not obscured, target size | Recommendation 12 December 2024 |
| [How to Meet WCAG (Quick Reference)](https://www.w3.org/WAI/WCAG22/quickref/) | Criterion wording, techniques and sufficient techniques | Updated 22 September 2025 |
| [MDN: CSS grid layout](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout) | Tracks, `minmax()`, placement, implicit tracks | Last modified 2026-10-05 |
| [MDN: Basic concepts of flexbox](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox) | Main and cross axis, flex basis, wrapping, min-size behavior | Last modified 2026-08-27 |
| [MDN: Using media queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries) | Media query syntax, ranges, mobile-first structure | Last modified 2026-09-08 |
| [MDN: CSS container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries) | `container-type`, `@container`, container units | Last modified 2026-07-08 |
| [MDN: CSS overflow](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_overflow) | `visible`, `hidden`, `clip`, `auto`, scroll containers | Last modified 2026-08-21 |
| [MDN: CSS logical properties and values](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values) | Inline/block properties and RTL behavior | Last modified 2025-11-18 |
| [MDN: clamp()](https://developer.mozilla.org/en-US/docs/Web/CSS/clamp) | Fluid type and spacing with bounded ranges | Accessed 2026-12-07 |
| [MDN: aspect-ratio](https://developer.mozilla.org/en-US/docs/Web/CSS/aspect-ratio) | Reserving media space and preventing shift | Accessed 2026-12-07 |
| [MDN: scroll-padding-top](https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-padding-top) | Offsetting sticky headers for anchors and focus | Accessed 2026-12-07 |
| [MDN: Element.scrollWidth](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollWidth) | Detecting overflow in a container or the document | Accessed 2026-12-07 |
| [web.dev: Learn Responsive Design](https://web.dev/learn/design/) | Responsive layout practice and progressive enhancement | Accessed 2026-12-07 |
| [web.dev: Responsive web design basics](https://web.dev/articles/responsive-web-design-basics) | Viewport meta, fluid grids, breakpoints | Last updated 2019-02-12 |
| [web.dev: Cumulative Layout Shift](https://web.dev/articles/cls) | Sources of shift and reserved space | Last updated 2023-04-12 |

## Normative versus advisory

Distinguish the two when reporting:

- **Normative.** WCAG success criteria state a requirement for a conformance target. "Content must reflow at 320 CSS px" comes from SC 1.4.10. A project targeting WCAG 2.2 AA inherits it; a project targeting an earlier standard does not automatically inherit 2.2-only criteria.
- **Advisory.** MDN and web.dev explain behavior and good practice. They are authoritative about browser behavior and useful for technique, but they do not create a conformance obligation.
- **Project-specific.** The design tokens, support matrix, minimum viewport and acceptance criteria are product decisions. No external source can replace them.

Do not upgrade an advisory recommendation into a requirement without the project's target standard or an owner decision.

## Version statements used in this skill

- WCAG 2.2 first became a W3C Recommendation on 5 October 2023; the current edition is dated 12 December 2024. SC 2.4.11 Focus Not Obscured (Minimum), 2.5.7 Dragging Movements, 2.5.8 Target Size (Minimum), 3.2.6 Consistent Help, 3.3.7 Redundant Entry and 3.3.8 Accessible Authentication (Minimum) are 2.2 additions.
- Container queries, `:has()`, subgrid, `dvh`, `overflow: clip` and anchor positioning have version-dependent support. Check the project's browser matrix and provide a fallback; do not treat a current MDN page as proof that every supported browser has the feature.
- `minmax(0, 1fr)` and `min-width: 0` are long-standing behaviors, not new features. They are safe defaults for shrinkable grid and flex items.
- `100vw` includes the scrollbar in desktop browsers. This is current behavior, not a version threshold; verify in the target engine.

The installed browser versions and the project's support matrix win over any statement here. A source date is the date of the document, not a claim about the project.

## How to use a source in a review

1. Name the rule in the report: which criterion or behavior is at stake.
2. Cite the document and date, not a paraphrase of a paraphrase.
3. State the project evidence: viewport, browser, content, screenshot or console result.
4. If the source and observed behavior disagree, report both and treat the tested browser behavior as the working constraint pending a decision.
5. If the support matrix is unknown, mark the feature as unverified rather than assuming support.

## What this reference does not source

- Visual hierarchy, typography and brand composition: `ui-ux-design`.
- CSS fundamentals, cascade and the box model in isolation: `html-css`.
- Component API and variants: `frontend-components`.
- Page shells and route composition: `frontend-architecture`.
- Internationalization policy and locale expansion: `frontend-internationalization`.
- Performance budgets and field metrics: `frontend-performance`.
- Screenshot regression infrastructure: `testing-visual`.

## Maintenance note

Re-check this register when WCAG is revised, when a target browser changes support for a cited feature, or when the project changes its support matrix. Update the date of the check and the installed versions; do not update a compatibility claim from memory.

## Sources

- W3C, [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/), W3C Recommendation 12 December 2024. Accessed 2026-12-07.
- W3C WAI, [How to Meet WCAG (Quick Reference)](https://www.w3.org/WAI/WCAG22/quickref/), updated 22 September 2025. Accessed 2026-12-07.
- MDN, [CSS grid layout](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout) (2026-10-05); [Basic concepts of flexbox](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox) (2026-08-27); [Using media queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries) (2026-09-08). Accessed 2026-12-07.
- MDN, [CSS container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries) (2026-07-08); [CSS overflow](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_overflow) (2026-08-21); [CSS logical properties and values](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values) (2025-11-18). Accessed 2026-12-07.
- MDN, [clamp()](https://developer.mozilla.org/en-US/docs/Web/CSS/clamp); [aspect-ratio](https://developer.mozilla.org/en-US/docs/Web/CSS/aspect-ratio); [scroll-padding-top](https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-padding-top); [Element.scrollWidth](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollWidth). Accessed 2026-12-07.
- web.dev, [Learn Responsive Design](https://web.dev/learn/design/); [Responsive web design basics](https://web.dev/articles/responsive-web-design-basics) (2019-02-12); [Cumulative Layout Shift](https://web.dev/articles/cls) (2023-04-12). Accessed 2026-12-07.
