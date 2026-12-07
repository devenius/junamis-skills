---
name: frontend-layout
description: "Use when building or debugging responsive web layout: grid, flexbox, containers, breakpoints, overflow, reflow, zoom, sticky elements or RTL. Covers choosing the right layout mechanism, preventing horizontal scroll and clipped content, and verifying at small widths, large text and translated content."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend layout

## Purpose and activation

Produce a layout that adapts to the content and the viewport instead of to one designer's screen. The deliverable is a small set of layout rules (container, flow, grid/flex choice, breakpoints, overflow policy) with evidence at the narrowest supported width, at zoom, with long text and in RTL where applicable.

Activate when:

- a page or component breaks, scrolls horizontally, overlaps or clips at some widths;
- a responsive grid, sidebar, card collection, dashboard, table or form layout is being designed;
- breakpoints, container widths, spacing or fluid type need a decision;
- overflow, sticky headers, modals, tables or long words cause layout defects;
- an existing layout must support zoom, reflow, large text, RTL or a new locale.

## When not to use

- Visual hierarchy, typography, color and brand composition: use `ui-ux-design` (planned).
- A component's API, variants or interaction contract: use `frontend-components`.
- Page structure, route composition or module boundaries: use `frontend-architecture`.
- CSS fundamentals such as the box model, selectors or cascade in isolation: use `html-css`.
- CSS layout mechanics such as track sizing, intrinsic sizing and container-query containment: use `html-css-layouts`; this capability owns application-level composition, page shells and cross-component responsive behavior.
- Animation choreography or motion design beyond reduced-motion handling: use `ui-ux-design` (planned) and the project's motion guidance.
- A native app layout: use the platform skill.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Design tokens | Breakpoints, container widths, spacing scale, gutters, radii and typography scale. |
| CSS approach | Utility classes, CSS modules, preprocessor, CSS-in-JS, cascade layers, framework styling. |
| Support matrix | Minimum viewport, browsers and versions, zoom/reflow requirement, touch and pointer inputs. |
| Content variability | Longest labels, user-generated text, tables, code blocks, images, empty and error states, translated locales. |
| Writing modes | LTR only or RTL locales; vertical writing if the product supports it. |
| Existing patterns | Page shells, sidebars, dashboards, card grids, sticky headers, modal sizing. |
| Constraints | Fixed third-party widget widths, embedded content, email/print requirements, performance budget. |
| Acceptance | Target widths, zoom level, reflow requirement, RTL locales and the specific defect to remove. |

Reproduce the defect at the width where it occurs before changing CSS. Record the browser, viewport and zoom.

## Workflow

1. **Inventory content and constraints.** List the widest, tallest and most variable content: long words, URLs, code, tables, translated labels, large images, empty states. Layout fails because content was not part of the design.
2. **Choose the simplest mechanism.** Normal flow for documents, flexbox for one-dimensional distribution, grid for two-dimensional alignment, multi-column for text columns, container queries for component-local adaptation. Do not reach for grid when a block with `max-width` and margins is enough.
3. **Set the page container.** Use a max-width in `rem`, centered with `margin-inline: auto`, plus inline padding that survives small screens. Decide whether the container is fluid, capped or full-bleed at each region.
4. **Build mobile-first.** Write the narrow layout as the default and add complexity at wider content breakpoints. Avoid hiding essential content on small screens; reorder or stack instead.
5. **Choose breakpoints from content.** Add a breakpoint where the content actually breaks (line length, card minimum, navigation crowding), not at device names. Keep the number small and document what each one changes.
6. **Control sizing explicitly.** Use `minmax(0, 1fr)` in grid tracks and `min-width: 0` on flex/grid children that contain long content. Set `min-height: 0` for column flex children that must scroll. Prefer `min-height` over fixed `height`.
7. **Decide overflow behavior per region.** Page-level horizontal scroll is a defect. A data table, code block or map may scroll inside a labeled, keyboard-reachable region. Never use `overflow: hidden` on the page to hide a layout bug.
8. **Use logical properties.** Prefer `margin-inline`, `padding-block`, `inset-inline-start`, `border-inline` and `text-align: start` so RTL works without mirroring every rule. Test with `dir="rtl"` and a real translated string.
9. **Handle viewport and sticky edges.** Use dynamic viewport units where supported, provide a fallback, and add `scroll-padding-top` equal to a sticky header so focused anchors are not obscured.
10. **Verify the matrix.** Check the narrowest width, a mid width, a desktop width, 200% text resize, 320 CSS px reflow, long content and RTL. Record what was checked.

### Choosing the layout mechanism

| Need | Mechanism | Watch for |
|---|---|---|
| Document flow, readable text | Block layout with `max-width` | Line length beyond roughly 70–80 characters. |
| One-dimensional row/column, distribution, wrapping | Flexbox | `min-width: auto` blowout; `flex-wrap` changing reading order. |
| Two-dimensional tracks, overlap, named areas | Grid | Implicit tracks; fixed heights; dense packing that reorders content. |
| Component adapts to its slot, not the viewport | Container queries | Unsupported browsers; every container needs `container-type`. |
| Global page changes at a viewport threshold | Media queries | Device-named breakpoints and too many of them. |
| Fluid type or spacing | `clamp()` with a bounded range | Text that becomes too small or ignores user zoom. |

## Layout rules

- Content order in the DOM is reading and focus order. CSS `order`, grid placement and `flex-direction: row-reverse` can desynchronize visual and keyboard order; use them deliberately and verify.
- Avoid fixed heights on text containers. Let content define height; use `min-height` for skeletons and reserved space.
- Prefer `gap` over margins between siblings. It does not collapse and works with wrapping.
- A scroll container needs a reason, a visible affordance and keyboard access. Do not trap touch scrolling or hide the scrollbar without an alternative.
- Images and media use `max-width: 100%`, intrinsic dimensions and `aspect-ratio` to reserve space. Prevent layout shift rather than fixing it after load.
- Tables keep semantic markup. A wrapper may scroll horizontally; add `tabindex="0"` and an accessible name so keyboard users can reach it.
- Sticky and fixed elements must not cover focused content, anchors or the bottom of a modal. Test with the keyboard, not only the mouse.
- `overflow: clip` does not create a scroll container; `overflow: hidden` can still be scrolled programmatically. Choose based on whether scrolling is intended.
- Use `dvh`/`svh` with a `vh` fallback for full-height mobile layouts; browser UI changes the visual viewport.
- Avoid absolute positioning for primary layout. It removes elements from flow and breaks when content grows or translations expand.

## Correctness, accessibility and performance

**Correctness**

- Test with the longest real content, not lorem ipsum. Include unbroken URLs, code, numbers and long compound words.
- Reserve space for images, embeds and async content to avoid cumulative layout shift.
- Verify at browser zoom as well as responsive mode; zoom changes CSS pixels and exposes fixed-width assumptions.
- Check print or email rendering only if the project supports it; do not assume screen CSS applies.

**Accessibility**

- Reflow: content must be usable at 320 CSS pixels width without two-dimensional page scrolling, except for content that genuinely requires two dimensions such as maps and data tables.
- Text resize: at 200%, no content or functionality is lost, and text does not overlap.
- Text spacing: increased line height, paragraph, letter and word spacing must not clip content.
- Focus visibility: a sticky header or overlay must not obscure the focused element; provide scroll padding or offset.
- Target size: touch targets should meet the project's target (WCAG 2.2 minimum is 24×24 CSS pixels) with adequate spacing.
- Do not convey layout-dependent meaning by position alone; reading order must remain coherent.

**Performance**

- Prefer CSS layout over JavaScript measurement. Reading layout in a resize handler causes forced reflow and jank.
- Use `content-visibility` and containment only after measuring; they can change find-in-page, accessibility and scroll behavior.
- Large background images, fonts and embeds affect LCP and CLS; coordinate with `frontend-performance` (planned).
- Avoid layout thrash from repeated reads and writes in the same frame.

Version-dependent advice: container queries, `:has()`, subgrid, `dvh`, `overflow: clip` and anchor positioning vary by browser version. Check the support matrix and provide a fallback before relying on one.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Horizontal page scroll | Find the element wider than the viewport; fix its width, min-width or long content. Do not hide overflow on `body`. |
| Grid or flex item blows out | Set `min-width: 0` / `minmax(0, 1fr)`; allow wrapping or truncation with an accessible full value. |
| Content clipped at zoom | Remove fixed heights and widths; let text wrap; retest at 200% and 320 px. |
| Focus hidden under sticky header | Add `scroll-padding-top` and verify keyboard traversal; reduce header height if needed. |
| Modal taller than viewport | Constrain with `max-height` and internal scrolling; keep the close action reachable; test mobile browser chrome. |
| Table unusable on mobile | Use an internal scroll region with keyboard access, or a responsive representation that preserves headers and relationships. |
| Breakpoint spaghetti | Collapse to content-based breakpoints and document each; remove device-specific one-offs. |
| RTL layout broken | Replace physical properties with logical ones; test a real RTL locale, not only `dir="rtl"` on English text. |
| Images cause layout shift | Add width/height or `aspect-ratio`; reserve the box before the image loads. |

If a target browser or device is unavailable, state which widths and engines were actually checked and mark the rest unverified.

## Verification and completion criteria

Complete when:

- the layout is correct at the narrowest supported width, a mid width and a desktop width;
- `document.documentElement.scrollWidth <= document.documentElement.clientWidth` at the narrow width, with no hidden overflow masking a defect;
- content remains usable at 200% text resize and 320 CSS px reflow;
- long labels, long words, empty states and error text do not overlap or clip;
- keyboard focus remains visible and unobscured, including near sticky headers and inside scroll regions;
- RTL and translated locales are checked where the product supports them;
- screenshots or a written viewport record show what was tested.

Use browser DevTools responsive mode, zoom controls, a text-spacing override and the actual project build. Report exact widths, browsers and any unverified target.

## Related first-party skills

Load only what the task needs.

- `frontend`: family context and cross-cutting interface rules.
- `frontend-accessibility`: focus visibility, reflow, target size and assistive-technology checks.
- `frontend-components`: component anatomy, variants and internal overflow behavior.
- `frontend-architecture`: page shells, route composition and ownership of layout regions.
- `html-css`: CSS fundamentals, cascade and box model.
- `ui-ux-design` (planned): visual hierarchy, spacing and responsive design intent.
- `frontend-internationalization` (planned): RTL, locale expansion and writing modes.
- `frontend-performance` (planned): CLS, image sizing and rendering cost.
- `testing-visual` (planned): screenshot and viewport regression coverage.

## External recommendations

None. Layout decisions depend on the project's design tokens, content and support matrix; generic layout guidance would not replace inspecting those constraints.

## Sources

- MDN, *CSS grid layout*, last modified 2026-10-05; *Basic concepts of flexbox*, last modified 2026-08-27. Accessed 2026-12-07.
- MDN, *Using media queries*, last modified 2026-09-08; *CSS container queries*, last modified 2026-07-08. Accessed 2026-12-07.
- MDN, *CSS overflow*, last modified 2026-08-21; *CSS logical properties and values*, last modified 2025-11-18. Accessed 2026-12-07.
- MDN, *Overflowing content*, last modified 2026-08-28. Accessed 2026-12-07.
- W3C, *WCAG 2.2*, W3C Recommendation 12 December 2024, success criteria 1.4.4, 1.4.10, 1.4.12, 2.4.11 and 2.5.8; WAI, *Quick Reference*, updated 22 September 2025. Accessed 2026-12-07.
- web.dev, *Responsive web design basics*, last updated 2019-02-12. Foundational; browser behavior was checked against current MDN pages above.

## Reference map

| File | Load when |
|---|---|
| [Layout systems](references/layout-systems.md) | Choosing grid, flex, container queries or flow, and setting containers, tracks and breakpoints |
| [Responsive verification](references/responsive-verification.md) | Building the viewport, zoom, text-spacing, RTL and overflow test matrix |
| [Failure modes](references/failure-modes.md) | Diagnosing horizontal scroll, blowout, clipping, sticky overlap or table overflow |
| [Sources](references/sources.md) | Checking the exact standard or article behind a layout rule |
