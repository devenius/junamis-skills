# Layout systems

## When to load this reference

Load when composing an application shell, page regions or cross-component responsive behavior. For the underlying CSS mechanisms, `html-css-layouts` is the canonical first-party reference; keep this file aligned with it.

## Choose from the content

Name the content shape first, then pick the mechanism. A framework's grid component is an implementation detail; it does not decide whether the layout needs one dimension or two.

| Content shape | Mechanism | Why | Avoid |
|---|---|---|---|
| Prose, documentation, articles | Block flow with `max-width` and `margin-inline: auto` | Line length is the constraint | Wrapping paragraphs in a grid for centering |
| Toolbar, button row, tag list | Flexbox with `gap` and `flex-wrap` | One-dimensional distribution | Grid with a single row |
| Dashboard, card collection, page shell | Grid with explicit tracks and `minmax()` | Two-dimensional alignment | Absolute positioning per panel |
| Sidebar plus main content | Grid `auto minmax(0, 1fr)` | The main column must shrink | `1fr 1fr` when the sidebar is fixed |
| Component reused in narrow and wide slots | Container query | Responds to the slot, not the viewport | A media query guessing the slot width |
| Data table that must stay a table | Scroll region with `<table>` intact | Preserves row and column relationships | Card conversion that drops headers |

Decision rule: if a single `max-width` plus margins solves it, stop. Use flexbox or grid only for the distribution they add.

## Set the page container once

```css
.page {
  inline-size: min(100% - 2 * var(--gutter), 72rem);
  margin-inline: auto;
}
```

- Use `rem` for the cap so it tracks the user's default font size; a `px` cap still scales under browser zoom but ignores that preference.
- Keep inline padding outside the cap, or subtract it with `min()`, so text never touches the edge at 320 CSS px.
- Prefer `inline-size` to `width`; it follows the writing mode.
- A full-bleed child inside a centered container needs `100vw` plus negative margins, and `100vw` includes the scrollbar on desktop. Confirm there is no horizontal scroll.
- Do not set `overflow-x: hidden` on `html` or `body` to hide a container that is too wide. Fix the width.

## Grid rules

```css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
  gap: var(--space-4);
}
```

- `minmax(0, 1fr)` prevents a long word or wide child from expanding the track. `1fr` alone is `minmax(auto, 1fr)`, and `auto` respects min-content.
- `auto-fit` collapses empty tracks; `auto-fill` keeps them. Choose deliberately for the desired width at low item counts.
- Put `min(18rem, 100%)` inside `minmax()` so the minimum never exceeds a narrow container.
- Define explicit rows for page shells. Implicit rows default to `auto` and can grow unexpectedly.
- Named areas suit a page shell but are rigid for content-driven lists; do not name an area per card.
- `grid-auto-flow: dense` can move an item into an earlier visual slot, desynchronizing DOM and focus order. Use it only for non-interactive, non-ordered content.

## Flex rules

```css
.row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  align-items: center;
}

.row > .grow {
  flex: 1 1 12rem;
  min-inline-size: 0;
}
```

- A flex item's default `min-width: auto` refuses to shrink below its content. Add `min-inline-size: 0` to the child that must truncate or wrap.
- For a column that must scroll inside a fixed-height shell, set `min-height: 0`; otherwise it expands the parent.
- `flex-wrap` changes visual lines but not DOM order. Keep reading order correct in the markup.
- `justify-content: space-between` with wrapping strands the last row. Use `gap` and start alignment when wrapping is expected.
- `row-reverse` and `column-reverse` change visual order but not DOM or keyboard order, so the two can diverge. Use them only when intentional and verified.

## Container queries

```css
.card-slot { container-type: inline-size; container-name: card; }
.card { display: grid; gap: var(--space-3); }

@container card (min-width: 32rem) {
  .card { grid-template-columns: 8rem minmax(0, 1fr); align-items: start; }
}
```

- `container-type: inline-size` applies size containment on the inline axis. The container cannot size itself from its contents there, so give it a width from its parent.
- A query only matches ancestors with a container. `container-type` on the element itself does not make its own query match; put it on the wrapper.
- Container units (`cqw`, `cqi`, `cqmin`) resolve against the nearest container. Do not use them for page-level type.
- Provide a fallback: a single-column default that works without the query is usually enough. Do not hide content behind the enhancement.
- Use container queries for component-local adaptation and media queries for page-level changes. Mixing both for one decision creates two sources of truth.

## Breakpoints from content

Add a breakpoint where the content breaks: a line exceeds a comfortable measure, cards fall below their minimum, navigation crowds, or a table stops fitting. Device names are not requirements.

```css
/* Mobile-first: the narrow layout is the default. */
.nav { display: flex; flex-wrap: wrap; gap: var(--space-2); }

@media (width >= 48rem) {
  .nav { flex-wrap: nowrap; }
}
```

- Write the narrow layout first and add complexity with `min-width` queries.
- Keep the count small. Each breakpoint needs a documented reason and a named change; delete one-offs that fix a single component.
- Prefer `em`/`rem` in media queries so the breakpoint follows the user's font size.
- Range syntax (`width >= 48rem`) is clear but version-dependent; use `min-width` where the support matrix requires it.
- Do not target specific devices. A new phone or foldable invalidates the assumption.

## Fluid type and spacing

```css
h1 { font-size: clamp(1.75rem, 1.4rem + 1.5vw, 2.5rem); }
```

- The preferred term may use viewport units; both bounds must be in `rem`. An unbounded `clamp()` can produce oversized headings.
- Fluid type does not replace user zoom. At 200% zoom text must still wrap and remain readable.
- Do not set `font-size` in `vw` alone. It ignores the user's base size and can become unreadably small.
- Use a spacing scale for gaps and padding. Fluid spacing is acceptable when its bounds are deliberate and documented.

## Logical properties and RTL

| Physical | Logical | Effect |
|---|---|---|
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` | Follows `dir` |
| `padding-top` / `padding-bottom` | `padding-block-start` / `padding-block-end` | Follows writing mode |
| `left` / `right` | `inset-inline-start` / `inset-inline-end` | Positions from the start edge |
| `border-left` | `border-inline-start` | Mirrors correctly |
| `text-align: left` | `text-align: start` | Aligns to the reading start |
| `width` / `height` | `inline-size` / `block-size` | Follows writing mode |

Test with a real RTL locale and translated strings, not `dir="rtl"` on English text. Icons that imply direction may need mirroring; logos, clocks and media controls usually do not.

## Review checklist

- The mechanism matches the content shape and the simplest option was considered first.
- The container is capped in `rem`, centered with `margin-inline`, and has inline padding at the narrowest width.
- Grid tracks use `minmax(0, 1fr)` where content can be long; flex children that must shrink have `min-inline-size: 0`.
- No fixed heights on text containers; media reserves space with `aspect-ratio` or dimensions.
- Breakpoints are content-based, few, documented and written mobile-first.
- Overflow is intentional per region; the page itself does not scroll horizontally.
- Logical properties are used; a real RTL locale was checked where supported.
- Container queries and other version-dependent features have a working default.

## Sources

- MDN, [CSS grid layout](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout), last modified 2026-10-05; [minmax()](https://developer.mozilla.org/en-US/docs/Web/CSS/minmax). Accessed 2026-12-07.
- MDN, [Basic concepts of flexbox](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox), last modified 2026-08-27. Accessed 2026-12-07.
- MDN, [Using media queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries), last modified 2026-09-08; [CSS container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries), last modified 2026-07-08. Accessed 2026-12-07.
- MDN, [clamp()](https://developer.mozilla.org/en-US/docs/Web/CSS/clamp); [CSS logical properties and values](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values), last modified 2025-11-18. Accessed 2026-12-07.
- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/), Recommendation 12 December 2024: SC 1.4.4, 1.4.10 and 1.4.12. Accessed 2026-12-07.
- web.dev, [Learn Responsive Design](https://web.dev/learn/design/) and [Responsive web design basics](https://web.dev/articles/responsive-web-design-basics), last updated 2019-02-12. Accessed 2026-12-07.
