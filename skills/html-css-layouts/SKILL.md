---
name: html-css-layouts
description: "Build and debug responsive CSS layout: choosing Grid or Flexbox, intrinsic sizing, container queries, subgrid, overflow control, logical properties and fluid typography. Use when a page or component must reflow cleanly from narrow viewports to wide ones, when a layout overflows or collapses, or when breakpoints, container queries or responsive type need a deliberate strategy. Not for document semantics, cascade architecture, motion or framework component APIs."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: html-css
  category: web-frontend
  kind: capability
---

# CSS layout and responsive type

## Purpose and activation

Produce layout that follows content rather than device names: the right box model, the narrowest layout primitive that solves the problem, intrinsic sizing that survives translation and zoom, and typography that scales without hiding content. This capability owns spatial composition and reflow.

Activate when:

- A page must work from 320 CSS pixels to wide viewports, including 200% text size and 400% zoom.
- A grid or flex layout overflows, collapses, leaves dead space, or breaks when content changes.
- Breakpoints are duplicated across components, tied to device names, or driven by a fixed pixel grid.
- A component must respond to its own container rather than the viewport.
- Responsive typography, spacing or aspect ratios need a fluid strategy with documented bounds.
- RTL, vertical writing modes, long translations or user-generated text break the layout.

Deactivate when the defect is document semantics, the cascade, animation or a framework component contract.

## When not to use

| Situation | Use instead |
|---|---|
| Landmarks, headings, forms, labels, tables or native controls | `html-css-html` |
| Cascade conflicts, layers, specificity, tokens, color or themes | `html-css-css` |
| Transitions, keyframes, view transitions or reduced motion | `html-css-motion` |
| Page-level review spanning structure, style, layout and motion | `html-css` |
| Component props, slots, variants or framework rendering | `frontend-components` and the detected framework skill |
| Visual hierarchy, typography scale, brand or interaction design | `ui-ux-design` (planned) |
| Measured LCP, CLS or INP work beyond layout stability | `frontend-performance` (planned) |
| A dedicated accessibility audit or assistive-technology test plan | `frontend-accessibility` |

This skill does not choose a framework, redesign a visual language, replace a design token system or own motion choreography.

## Project discovery

Establish these before editing. Record observed facts and mark unknowns.

| Area | Evidence to collect |
|---|---|
| Browser matrix | `browserslist`, support policy, analytics. Name the oldest browser that must render the layout. |
| CSS pipeline | Plain CSS, Sass, PostCSS, Tailwind, CSS modules or CSS-in-JS; build, purge and prefix steps. |
| Existing primitives | Grid, Flexbox, container queries, subgrid, `@supports`, logical properties, `clamp()` and `aspect-ratio` already in use. |
| Breakpoints | Current values, where they are defined, whether they are tokenised, and which components duplicate them. |
| Tokens | Spacing, type, radius and container widths; whether values are fluid and how they are bounded. |
| Content stress | Longest strings, translation expansion, user-generated text, tables, code, media and empty states. |
| Writing modes | RTL, vertical writing, locale-specific line breaking and font metrics. |
| Acceptance | Target viewports, zoom and text-resize checks, and the observable result that proves completion. |

Read-only checks, run only where the files exist:

```bash
node -p "JSON.stringify(require('./package.json').browserslist ?? null)"
rg -n '@container|container-type|grid-template|repeat\(|minmax\(|clamp\(|@media|@supports|aspect-ratio|inline-size' src --glob '*.{css,scss,pcss,tsx,jsx,vue,svelte}'
rg -n 'width:\s*[0-9]+px|min-width:\s*[0-9]+px|overflow-x' src --glob '*.css'
```

Do not infer support from the development browser, and do not assume a breakpoint token exists because the design system usually has one.

## Workflow

1. **Restate the outcome.** Name the region, the content it holds, the viewports and zoom levels, and the evidence that proves the layout works.
2. **Capture a baseline.** Record computed widths, overflow, screenshots at 320, 768 and 1280 CSS pixels, and the failing content case. Reproduce with real long content, not lorem ipsum.
3. **Fix structure first.** Confirm the region has a correct container, heading and reading order. A layout cannot repair broken markup.
4. **Choose the primitive.** Use the decision table below. Prefer normal flow and intrinsic sizing before Grid, and Grid before positioning.
5. **Set the sizing contract.** Define the minimum, maximum and preferred size of each track or flex item. Add `min-width: 0` or `min-inline-size: 0` where text or media must shrink.
6. **Make it container-aware.** Move component-level responsiveness to container queries when the component is reused at different widths. Keep viewport media queries for page-level composition.
7. **Bound the fluid values.** Use `clamp()` or explicit min/max so text and spacing stop growing, and verify at 200% text size.
8. **Handle overflow deliberately.** Decide whether content wraps, scrolls, truncates or moves. Never hide content that the task requires.
9. **Verify.** Exercise the declared viewports, zoom, text spacing, long translations, RTL and the component at both container extremes. Record what was not exercised.
10. **Report.** Name the files, the chosen primitive, evidence, residual risk and status.

### Layout primitive selection

| Need | Primitive | Avoid |
|---|---|---|
| A row or column that wraps and distributes free space | Flexbox with `flex-wrap`, `gap` and `flex-basis` | Fixed widths and margins for spacing |
| A two-dimensional page or card grid with aligned tracks | Grid with `grid-template-columns` and `gap` | Nested flex percentage math |
| A responsive card collection without media queries | `repeat(auto-fit, minmax(min(100%, 18rem), 1fr))` | A breakpoint per card count |
| A component that changes at its own width | Container query with `container-type: inline-size` | Viewport media queries inside a reusable component |
| Alignment to a parent grid's tracks | `subgrid` where supported, with a fallback | Fragile negative margins |
| A fixed media ratio | `aspect-ratio` with `width: 100%` | Padding-top percentage hacks |
| Centering one item in available space | `place-items: center` on the container | Absolute positioning plus transforms |
| A sticky header inside a scroll region | `position: sticky` with a non-overflow ancestor | `position: fixed` plus manual offsets |
| A full-height mobile app shell | `min-block-size: 100dvh` with a `vh` fallback | `height: 100vh` alone |

## Layout decision points

- **Flexbox versus Grid.** Flexbox is one-dimensional and content-driven; Grid is two-dimensional and track-driven. Use Flexbox for a toolbar or a wrapping tag list, Grid for a page frame or an aligned card matrix. Either can nest; choose the one that expresses the constraint.
- **Intrinsic versus explicit tracks.** Prefer `auto`, `min-content`, `max-content`, `fit-content()` and `minmax()` over fixed pixel tracks. Fixed tracks are acceptable for icons, borders and genuinely fixed chrome.
- **Fluid versus stepped.** Use `clamp()` for type and spacing within a bounded range. Use content-driven breakpoints when the composition changes, not when a device name changes.
- **Viewport versus container queries.** A page-level sidebar or masthead may respond to the viewport. A card, table or panel reused in several columns should respond to its container.
- **Wrap versus scroll.** Wrapping is the default for text and controls. Horizontal scroll is defensible for a data table, code block, carousel or map; it must be keyboard-accessible and labelled.
- **Clamp versus hide.** Prefer wrapping, then truncation with an accessible full value, then scroll. Do not use `overflow: hidden` to make a layout "fit".
- **Logical properties.** Use `margin-inline`, `padding-block`, `inline-size` and `border-start-start-radius` so RTL and vertical writing keep working. Physical properties are acceptable when the design is deliberately directional.

## Correctness, accessibility and performance

**Correctness**

- Declare the box model once (`box-sizing: border-box`) and do not fight it locally.
- Keep `min-width: auto` in mind: grid and flex items refuse to shrink below their content by default. Set `min-width: 0` on the item that must shrink.
- Understand `fr` sizing: `1fr` has an automatic minimum. Use `minmax(0, 1fr)` when a track must be allowed to shrink below its content.
- Reserve space for images with `aspect-ratio` or `width`/`height` attributes; avoid layout shift when media loads.
- Test with the longest realistic string, the largest font, an empty state and an error message, not only the happy path.
- Prefer `gap` over margins between siblings; it survives wrapping and does not collapse.

**Accessibility**

- Content must reflow at 320 CSS pixels without two-dimensional scrolling, except genuinely two-dimensional content such as data tables and maps (WCAG 1.4.10).
- Support 200% text resize and the WCAG 1.4.12 text-spacing overrides without clipping or overlap.
- Preserve reading and focus order when using Grid placement, `order`, `row-reverse` or absolute positioning. Visual order must match DOM order for meaningful content.
- Do not remove focus outlines to make a layout look clean; reserve space for the focus ring.
- Horizontal scroll regions need a visible label, keyboard access and a focusable container. Do not trap focus.
- Respect `prefers-reduced-motion` when a layout transition accompanies the change.

**Performance**

- Animate transform and opacity, not width, height, top or left. Layout-affecting animation forces reflow.
- Container queries are cheap at rest but can multiply style recalculation if many containers change at once; measure before blaming them.
- Avoid deep nesting of grids and flex containers on long lists. Keep the DOM depth proportional to the content.
- `content-visibility: auto` can skip off-screen layout work, but it changes find-in-page and accessibility behavior; verify before adopting.
- Large `box-shadow`, `filter` and `backdrop-filter` surfaces cost paint time. Keep them off scrolling containers where possible.

**Version-dependent advice**

Container queries, `subgrid`, `:has()`, `text-wrap: balance`/`pretty`, `dvh`/`svh`/`lvh`, `@starting-style` and view transitions depend on the browser matrix. Check the declared targets, provide a fallback, and record the source and date. Do not present a Baseline feature as universally available without checking.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| A grid or flex item overflows its track | Automatic minimum size from long content or media | Set `min-width: 0` / `min-inline-size: 0` on the item, or `minmax(0, 1fr)` on the track. |
| Content is cut off at 320 px or 200% text | Fixed widths, `white-space: nowrap` or `overflow: hidden` | Replace fixed widths with `max-width`/intrinsic sizing, allow wrapping and retest. |
| Cards leave a large empty column | `auto-fill` with a fixed minimum and too few items | Use `auto-fit` when stretching is intended, or adjust the track minimum. |
| A container query never matches | The container lacks `container-type`, or the queried element is the container itself | Add `container-type: inline-size` to the intended ancestor and query a descendant. |
| Sticky element does not stick | An ancestor has `overflow: hidden`, `auto` or `clip` | Move the scroll container or the sticky element so the scroll ancestor is the intended one. |
| Layout breaks only in RTL or vertical writing | Physical margins, widths and directional icons | Convert to logical properties and mirror icons deliberately. |
| Full-height shell jumps on mobile | `100vh` includes or excludes browser chrome differently | Use `100dvh` with a `vh` fallback and test browser chrome states. |
| A table forces page-wide horizontal scroll | The table is wider than the viewport | Wrap the table in a labelled, focusable scroll region; do not shrink text below legibility. |
| Text overlap after user spacing overrides | Fixed line-height and fixed-height containers | Use unitless line-height and min-height instead of height. |
| A visual reorder confuses keyboard users | `order`, `row-reverse` or absolute placement diverges from DOM order | Keep DOM order meaningful or limit reordering to non-essential decoration. |

If the required browser, device, zoom setting or assistive technology is unavailable, report `blocked`, name the missing check and leave the recommendation conditional.

## Verification and completion criteria

Use the project's own checks, then targeted manual evidence:

- Screenshots or computed layout checks at 320, 768 and 1280 CSS pixels, and at the widest supported viewport.
- Browser zoom at 200% and 400%, plus the WCAG 1.4.12 text-spacing overrides, with no clipping or overlap.
- The longest translation, a long unbroken string, an empty state and an error state.
- Container-query component at both ends of its container range.
- RTL and, where supported, a vertical writing mode.
- Keyboard walkthrough for any scroll region, sticky element or reordered layout.
- `prefers-reduced-motion` when the change includes a layout transition.

The task is complete when the layout reflows without unintended two-dimensional scrolling, reading and focus order remain correct, fluid values are bounded, the declared browser matrix renders the chosen primitives or their fallbacks, and the report lists commands, observed results and untested browsers or content.

## Related first-party skills

Load only what the task needs; none is mandatory.

- `html-css` — family entry point when the layout question is mixed with semantics, cascade or motion.
- `html-css-html` — correct structure, landmarks and native controls before layout.
- `html-css-css` — cascade, layers, tokens and custom properties that the layout consumes.
- `html-css-motion` — transitions, view transitions and reduced motion around layout changes.
- `frontend-layout` — application-level layout composition across routes and shells.
- `frontend-accessibility` — a dedicated reflow, zoom or assistive-technology audit.
- `frontend-performance` — measured CLS, LCP or INP work once layout stability is established.
- `ui-ux-design` (planned) — visual hierarchy and typography intent.
- `frontend-internationalization` (planned) — RTL, locale expansion and writing modes.

When a named skill is planned or unavailable, apply this skill's method and record the gap.

## External recommendations

None. Layout guidance comes from the CSS specifications, MDN and the project's design system. No external skill is required, and none should be bundled. If a project already uses an approved external recommendation, treat it as optional and keep this first-party guidance as the fallback.

## Sources

- MDN Web Docs, *CSS layout*, last modified 18 November 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_layout
- MDN Web Docs, *CSS Grid Layout*, last modified 20 November 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout
- MDN Web Docs, *CSS Flexible Box Layout*, last modified 12 November 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout
- MDN Web Docs, *CSS container queries*, last modified 8 July 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries
- MDN Web Docs, *clamp()*, last modified 6 October 2026, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/CSS/clamp
- W3C, *CSS Grid Layout Module Level 2*, Candidate Recommendation Draft 26 March 2025, accessed 2026-12-07: https://www.w3.org/TR/css-grid-2/
- W3C, *CSS Flexible Box Layout Module Level 1*, Candidate Recommendation Snapshot 19 November 2018, accessed 2026-12-07: https://www.w3.org/TR/css-flexbox-1/
- W3C, *CSS Containment Module Level 3*, Working Draft 18 August 2022, accessed 2026-12-07: https://www.w3.org/TR/css-contain-3/
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024; success criteria 1.4.4, 1.4.10 and 1.4.12, accessed 2026-12-07: https://www.w3.org/TR/WCAG22/

## Reference map

| File | Load when |
|---|---|
| `references/layout-systems.md` | Choosing Grid, Flexbox, subgrid or container queries; sizing tracks and flex items; designing fluid type and breakpoints. |
| `references/failure-modes.md` | Diagnosing overflow, collapse, sticky, RTL, zoom or container-query failures and choosing a safe recovery. |
| `references/sources.md` | Checking specification editions, feature support and the evidence rules for version-dependent layout. |
