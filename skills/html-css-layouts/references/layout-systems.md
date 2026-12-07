# Layout systems

## When to load this reference

Load when choosing a layout primitive, sizing tracks or flex items, deciding between viewport and container queries, or designing fluid typography and spacing. Load before adding a new breakpoint, a percentage-based grid, or a positioning workaround.

## Choose the narrowest primitive

The cheapest layout is normal flow. Add complexity only when the content needs it.

| Constraint | First choice | Why |
|---|---|---|
| Stacked content with consistent spacing | Normal flow plus `gap` on a flex/grid parent, or margins | Fewest rules; survives content changes. |
| A single row or column that must wrap | Flexbox | One-dimensional, content-driven, easy wrapping. |
| Two-dimensional alignment | Grid | Tracks align across rows and columns. |
| Many equal cards that fill a row | Grid with `auto-fit`/`auto-fill` and `minmax()` | No per-breakpoint card counts. |
| A reusable component that changes at its own width | Container query | The component no longer depends on the viewport. |
| An element pinned within a scroll region | `position: sticky` | Keeps the element in flow and accessible. |
| A decorative overlay | `position: absolute` inside a positioned ancestor | Out of flow, but keep the accessible content in flow. |

Avoid `position: absolute` for primary layout. It removes the element from the sizing conversation and usually requires manual offsets that break on translation or zoom.

## Grid patterns

### Responsive card collection

```css
.cards {
  display: grid;
  gap: var(--space-m);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
}
```

`min(100%, 18rem)` prevents the track from exceeding the container when the container is narrower than `18rem`, which avoids overflow on small screens. `auto-fit` collapses empty tracks so a single card can stretch; use `auto-fill` when empty tracks should remain.

### Page frame with a flexible main column

```css
.page {
  display: grid;
  grid-template-columns: minmax(12rem, 16rem) minmax(0, 1fr);
  gap: clamp(1rem, 2vw, 2rem);
}

@media (width < 50rem) {
  .page {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

`minmax(0, 1fr)` is deliberate: a bare `1fr` has an automatic minimum and will refuse to shrink below a wide child, causing page-level overflow.

### Alignment with subgrid

```css
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 1rem;
}

.card {
  display: grid;
  grid-row: span 4;
  grid-template-rows: subgrid;
}
```

`subgrid` aligns the card's internal rows to the parent tracks. Check support in the declared browser matrix and provide a non-subgrid fallback that still reads correctly.

## Flexbox patterns

```css
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
}

.toolbar__search {
  flex: 1 1 16rem;
  min-width: 0;
}
```

Rules of thumb:

- Always set `flex-wrap` for toolbars and tag lists that may overflow.
- `flex: 1 1 16rem` expresses a preferred size; `flex: 1` alone distributes free space and can collapse the basis.
- `min-width: 0` lets a text or media child shrink instead of forcing overflow.
- Use `gap` instead of margins. Margins between wrapped items do not collapse evenly.
- Avoid `justify-content: space-between` for content that must not separate when it wraps; it creates large gaps at intermediate widths.
- `align-items: baseline` aligns text of different sizes; `center` aligns boxes.

## Container queries

```css
.card-host {
  container-type: inline-size;
  container-name: card;
}

@container card (min-width: 30rem) {
  .card {
    grid-template-columns: 8rem minmax(0, 1fr);
  }
}
```

- `container-type: inline-size` establishes an inline-size query container and applies containment on the inline axis: the container's inline size is computed without regard to its contents, while its block size can still depend on content. Do not put it on an element that must size to its content on the inline axis.
- A container cannot query itself. Put `container-type` on an ancestor and query a descendant.
- Container query length units (`cqw`, `cqh`, `cqi`, `cqb`) are relative to the nearest query container. Use them deliberately; they are not a substitute for `clamp()`.
- Keep a viewport fallback for browsers outside the support matrix; the component should still be usable without the query.
- Name containers when several nest; unnamed queries match the nearest eligible ancestor.

## Sizing vocabulary

| Value | Meaning | Typical use |
|---|---|---|
| `auto` | Track sized by content, stretched by available space in some contexts | Content-driven columns |
| `min-content` | Smallest size without overflow | Icon columns, gutters |
| `max-content` | Largest size without wrapping | Short labels that must not wrap |
| `fit-content(limit)` | Content size capped at a limit | Sidebars with a maximum |
| `minmax(min, max)` | Bounded track | Most responsive tracks |
| `fr` | Share of free space, with an automatic minimum | Flexible main columns |
| `minmax(0, 1fr)` | Flexible track allowed to shrink | Any track containing wide content |

Use `inline-size`/`block-size` and `min-inline-size`/`max-block-size` instead of `width`/`height` when the layout should survive writing modes.

## Breakpoints

- Choose breakpoints where the content stops working, not where a popular device sits.
- Prefer a small set of page-level breakpoints and container queries for components.
- Define breakpoints as custom properties or preprocessor variables, and use one direction consistently (mobile-first `min-width` or desktop-first `max-width`).
- Range syntax (`@media (width < 50rem)`) is readable but check support in the matrix; the `min-width`/`max-width` form is universally safe.
- Do not mix `em` and `px` breakpoints without a reason. `em`-based breakpoints respond to the user's default font size; `px` do not.
- Test the gaps between breakpoints. A layout that works at 768 and 1280 can still fail at 900.

## Fluid typography and spacing

```css
:root {
  --step-0: clamp(1rem, 0.95rem + 0.25vw, 1.125rem);
  --step-1: clamp(1.25rem, 1.15rem + 0.5vw, 1.5rem);
  --space-m: clamp(1rem, 0.75rem + 1vw, 1.5rem);
  --measure: 65ch;
}
```

- Bound both ends. Unbounded `vw` type becomes unreadable on ultrawide screens and too small on narrow ones.
- Use a relative unit inside `clamp()` so browser zoom and user font settings still scale the text.
- Keep body text near a comfortable measure (`45ch`–`75ch`); do not stretch paragraphs to the full viewport.
- Use `rem` for spacing that should follow the user's font size; use `px` only for hairlines and other genuinely fixed details.
- `text-wrap: balance` suits headings; `text-wrap: pretty` suits short body copy. Both are progressive enhancements; do not rely on them for correctness.
- Test at 200% text size. Fluid type that ignores user scaling fails WCAG 1.4.4.

## Overflow and scroll regions

- Let text wrap by default. Use `overflow-wrap: anywhere` for long unbroken strings such as URLs, and `hyphens: auto` only when the language supports it.
- A data table, code block, carousel or map may scroll horizontally. Wrap it in a labelled region with `tabindex="0"` so keyboard users can scroll it, and keep the label visible.
- `overflow: hidden` clips content and can also create an unwanted scroll container that breaks `position: sticky`. Prefer `overflow: clip` when clipping without scrolling is intended, and verify support.
- Use `scrollbar-gutter: stable` when a scrollbar appearing changes layout width.
- Use `overscroll-behavior` to stop scroll chaining only when the nested region is genuinely self-contained.

## Verification checklist

- 320, 768 and 1280 CSS pixels, plus the widest supported viewport.
- 200% text size and 400% zoom; WCAG 1.4.12 text-spacing overrides.
- Longest translation, long unbroken string, empty and error states.
- Component at both container extremes.
- RTL and vertical writing where supported.
- Keyboard access to every scroll region and sticky element.
- No unintended two-dimensional scrolling at 320 px.

## Sources

- MDN Web Docs, *CSS layout*, last modified 18 November 2026.
- MDN Web Docs, *CSS Grid Layout*, last modified 20 November 2026.
- MDN Web Docs, *CSS Flexible Box Layout*, last modified 12 November 2026.
- MDN Web Docs, *CSS container queries*, last modified 8 July 2026.
- MDN Web Docs, *clamp()*, last modified 6 October 2026.
- W3C, *CSS Grid Layout Module Level 2*, Candidate Recommendation Draft 26 March 2025.
- W3C, *CSS Flexible Box Layout Module Level 1*, Candidate Recommendation Snapshot 19 November 2018.
- W3C, *CSS Containment Module Level 3*, Working Draft 18 August 2022.
