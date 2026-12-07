# Layout failure modes

## When to load this reference

Load when a layout defect has a symptom but no obvious cause: horizontal page scroll, grid or flex blowout, clipped content at zoom, sticky headers covering focus, oversized modals, unusable tables, RTL breakage or layout shift. Load during diagnosis, before changing CSS.

## Triage in this order

Most layout defects are one of five causes. Check them in order; later checks are wasted while an earlier one holds.

| Order | Check | Evidence |
|---|---|---|
| 1 | Which element is wider than its container? | `getBoundingClientRect()` on descendants, DevTools overflow badge |
| 2 | Is a fixed width, height, `min-width` or `min-height` involved? | Computed styles, source search for `px` sizes |
| 3 | Is long or unbroken content expanding a track? | Replace with the longest real string and re-check |
| 4 | Is overflow hidden, clipped or scrolled to mask the defect? | Computed `overflow` on `html`, `body` and wrappers |
| 5 | Is the failure only at zoom, text spacing or RTL? | Re-run at 400% zoom and with the spacing override |

## Horizontal page scroll

| Likely cause | How to confirm | Recovery |
|---|---|---|
| Element with fixed `width` larger than the viewport | Computed width; the offender's right edge exceeds `clientWidth` | Replace with `max-width: 100%` or a fluid width |
| Grid track `1fr` expanded by min-content | The track grows when a long word is present | Use `minmax(0, 1fr)` |
| Flex child with default `min-width: auto` | Child does not shrink below its text width | Add `min-inline-size: 0` to the child |
| Long unbroken URL or code token | The overflow appears only with real content | `overflow-wrap: anywhere` on the text block, or a scroll region |
| `100vw` element plus a visible scrollbar | Overflow equals the scrollbar width | Use `100%` or subtract the scrollbar |
| Negative margin larger than the container padding | The element starts left of the viewport | Reduce the offset or keep it inside a clipping wrapper with a real reason |
| Absolutely positioned decoration | Offender has `position: absolute` and a negative inset | Constrain it or move it into a pseudo-element |

Never fix page scroll with `overflow-x: hidden` on `html` or `body`. It hides evidence, can disable `position: sticky` behavior on descendants and leaves the content clipped for keyboard and magnifier users.

## Grid or flex blowout

- A grid item's default minimum is its min-content size. `minmax(0, 1fr)` or `min-width: 0` is required for tracks that must shrink.
- A flex item's default `min-width: auto` has the same effect. Add `min-inline-size: 0` only to the item that must wrap or truncate; applying it broadly can collapse icons and controls.
- Nested grids multiply the problem: the outer track can be constrained while an inner grid still blows out. Check the deepest track.
- `min-height: 0` is the column-flex equivalent for a child that must scroll. Without it, the child's content expands the parent.
- `max-width: 100%` on an image does not override a `width` attribute unless CSS actually applies. Check the computed width.

## Clipped content at zoom or text resize

| Symptom | Cause | Recovery |
|---|---|---|
| Heading cut off at 200% zoom | Fixed `height` on the heading or its parent | Remove the height; use `min-height` with padding |
| Button label clipped | Fixed width and `white-space: nowrap` | Allow wrapping or widen the control; keep target size |
| Table cell text disappears | `overflow: hidden` with a fixed row height | Let rows grow; allow wrapping |
| Text overlaps the next element | Absolute positioning or a fixed line height | Return to flow; set line height in unitless values |
| Modal content unreachable | `height: 100vh` with a tall form | `max-height: 100dvh`, internal scroll, reachable close action |

Test with the longest translated label as well as zoom. A control that fits English at 100% may clip German at 200%.

## Sticky and fixed overlap

- A sticky header covers an anchor target after navigation. Add `scroll-padding-block-start` equal to the header's height on the scroll container.
- A sticky footer or cookie bar covers the focused field near the bottom. Reserve space with `padding-block-end` on the page or the form.
- Nested sticky elements can stack into a wall that leaves little viewport. Limit sticky to one level per axis unless the design justifies more.
- `position: fixed` inside a transformed ancestor becomes relative to that ancestor. Check for `transform`, `filter`, `perspective` or `contain` on parents.
- A fixed element inside a scroll container does not stay fixed to the viewport. Move it to the top layer or the document root.
- Test overlap with the keyboard, not the mouse: tab through every control and confirm the focused element is fully visible.

## Modal and overlay sizing

- Prefer `max-height: min(90dvh, 40rem)` plus `overflow: auto` on the body region, not a fixed height.
- Keep the header and footer outside the scrolling body so the title and close action remain reachable.
- On mobile, `100vh` includes area behind browser chrome. Use `dvh` with a `vh` fallback where required.
- A modal taller than the viewport must scroll internally; the page behind it should not scroll unless the design allows it.
- Do not set `overflow: hidden` on `body` without restoring scroll position and accounting for the scrollbar width.

## Tables on narrow screens

- Keep the table element and header relationships. A wrapper with `overflow-x: auto` is usually better than a card conversion that drops column headers.
- Make the wrapper keyboard reachable with `tabindex="0"` and an accessible name, for example `aria-label="Orders table, scroll horizontally"` or a visible caption.
- Check that the wrapper itself does not cause page scroll: `max-width: 100%` and `min-width: 0`.
- Sticky first column or header can help, but test with zoom and RTL; `position: sticky` inside a scroll container has edge cases.
- Never use `display: block` on table elements to force a layout; it destroys table semantics.

## Breakpoint sprawl

| Symptom | Cause | Recovery |
|---|---|---|
| Many nearly identical media queries | Device-specific one-offs accumulated | Collapse to content-based breakpoints and document each |
| Component breaks in a narrow slot at desktop width | Viewport query used for a component concern | Move the decision to a container query |
| Rules conflict at the same width | Overlapping `min` and `max` queries | Use one mobile-first direction and range syntax carefully |
| A single component needs five exceptions | The component's internal layout is wrong | Fix its own flow before adding outer queries |

## RTL and locale breakage

- Physical properties (`left`, `right`, `margin-left`, `text-align: left`) do not mirror. Replace them with logical equivalents.
- Directional icons mirror; logos, clocks and media controls usually do not. Decide per icon, not globally.
- Flex and grid follow the writing direction, but explicit `order` values do not. Re-check visual order against DOM order.
- Numbers, code, URLs and phone numbers may need `dir="ltr"` inside an RTL paragraph. Translated strings expand, so a layout that only fits the source locale is not verified.
- `background-position: left` and transforms with a horizontal translate do not flip automatically.

## Layout shift around media and async content

- Give images and video explicit `width`/`height` or `aspect-ratio` so the box is reserved before load.
- Reserve space for banners, validation summaries and async rows; inserting them above content moves everything below.
- Avoid rendering a skeleton with different geometry from the final content. A skeleton is a promise about size.
- Ads, embeds and iframes need a reserved container; do not let them size the page after load.

Measure shifts with the browser's layout-shift entries during development; do not claim a production score from a local trace.

## Stop conditions and reporting

Report the defect as unresolved and state the missing evidence when:

- the offending element cannot be identified because a third-party embed controls its internals;
- the defect reproduces only with production data or a device that is not available;
- the only available workaround hides overflow, disables zoom or removes content.

Record the route, state, viewport, zoom, browser and the smallest content that reproduces the defect. State what was changed and what was re-tested; do not mark a width as passing when it was not run.

## Sources

- MDN, [CSS overflow](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_overflow), last modified 2026-08-21; [overflow](https://developer.mozilla.org/en-US/docs/Web/CSS/overflow). Accessed 2026-12-07.
- MDN, [CSS grid layout](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout), last modified 2026-10-05; [minmax()](https://developer.mozilla.org/en-US/docs/Web/CSS/minmax). Accessed 2026-12-07.
- MDN, [CSS logical properties and values](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values), last modified 2025-11-18; [aspect-ratio](https://developer.mozilla.org/en-US/docs/Web/CSS/aspect-ratio). Accessed 2026-12-07.
- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/), Recommendation 12 December 2024: SC 1.4.4, 1.4.10, 1.4.12, 2.4.11, 2.5.8. Accessed 2026-12-07.
- web.dev, [Cumulative Layout Shift (CLS)](https://web.dev/articles/cls), last updated 2023-04-12. Accessed 2026-12-07.
