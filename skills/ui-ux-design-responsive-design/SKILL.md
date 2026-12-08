---
name: ui-ux-design-responsive-design
description: "Use when designing adaptive interfaces: choosing breakpoints, prioritizing content, using fluid type and layout, deciding between media and container queries, sizing touch targets, handling orientation, and testing reflow and zoom. Covers design-level decisions, not framework implementation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ui-ux-design
  category: web-frontend
  kind: capability
---

# UI/UX responsive design

## Purpose and activation

Decide how a single interface adapts across viewport widths, containers, orientations and input types without losing content, meaning or operability. The deliverable is a documented set of breakpoints or container thresholds, a content-priority order, fluid rules with safe minimums and maximums, and evidence from testing at real sizes.

Activate when:

- a layout breaks, overflows or becomes unusable at some widths;
- a team needs to define or rationalize breakpoints;
- a design must work in sidebars, cards or embedded panels, not just the viewport;
- touch targets, orientation or zoom/reflow behavior is in question;
- a responsive design is being reviewed before implementation.

## When not to use

- Implementing the CSS grid or flex layout in a framework: use the matching `frontend` skill.
- Conformance testing of reflow, target size or orientation against WCAG: use `frontend-accessibility`; this skill makes the design decision, that skill verifies it.
- Typographic scale, color or spacing aesthetics as a standalone question: use `ui-ux-design-visual-design`.
- Token structure for breakpoint and spacing values: use `ui-ux-design-design-system`.
- Broad discovery, personas or information architecture: use `ui-ux-design-discovery`.
- Interaction and motion behavior: use `ui-ux-design-interaction`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Target surfaces | Phones, tablets, laptops, large monitors, TVs, embedded/kiosk, print, email clients. |
| Support matrix | Real browsers and versions, not "modern browsers". |
| Existing breakpoints | Values in CSS, tokens, framework defaults, design file frames. |
| Content priority | What must remain visible and operable at the narrowest width. |
| Input types | Touch, pointer, keyboard, pen; hover capability. |
| Localization | Long strings, RTL, vertical writing, languages with tall glyphs. |
| Constraints | Minimum supported width, fixed-width embeds, data tables, maps, third-party widgets. |
| Acceptance | Widths and devices to test, and what counts as "no loss of content or function". |

WCAG's reflow criterion sets a useful baseline: content should work at a width equivalent to 320 CSS pixels (and 256 CSS pixels of height for horizontal-scrolling content) without two-dimensional scrolling, except for content that genuinely requires two dimensions. Confirm the target version and level from the project, do not assume.

## Workflow

1. **Start from content, not devices.** List the content and tasks, rank them, and decide what a user must still be able to do on the narrowest supported screen. Device names are a poor basis for breakpoints.
2. **Set breakpoints where the design breaks.** Choose thresholds where the layout stops working (line length too long, columns too narrow, controls collide), not at popular phone widths. Expect a small number: often one for narrow, one for medium and one for wide.
3. **Prefer intrinsic layout first.** Let grid and flex wrap and size by content (`minmax()`, `flex-wrap`, `auto-fit`) so many widths need no breakpoint at all. Add a query only when intrinsic layout is insufficient.
4. **Choose the query type.** Use media queries for page-level or viewport/device conditions (width, orientation, pointer, hover, prefers-reduced-motion, color scheme). Use container queries for reusable components whose space depends on where they are placed. A component should respond to its container, not the viewport.
5. **Make type and space fluid, with limits.** Use `clamp(min, preferred, max)` so type grows with the viewport but never below a legible minimum or above a comfortable maximum. Keep the maximum at least twice the minimum where text must survive 200% zoom.
6. **Protect touch targets.** Interactive targets should be large enough to hit reliably. WCAG 2.2 Target Size (Minimum) is 24 by 24 CSS pixels at AA, or sufficient spacing; platform guidance often asks for more. Prefer 44 by 44 or 48 by 48 for primary touch controls, and never shrink a target below the project's stated floor.
7. **Handle orientation.** Do not lock to portrait or landscape unless the content is genuinely orientation-essential (a bank check, a piano). Test both.
8. **Respect zoom and text resize.** Layout must survive 200% text resize and browser zoom without loss. Avoid fixed heights on text containers, and use relative units.
9. **Plan density.** Adjust spacing and information density per context (compact tables on wide screens, stacked cards on narrow), but keep the task identical.
10. **Test at real sizes and states.** Use the target widths, both orientations, zoom, long text and RTL. Record what passed and what did not.

### Safe defaults and alternatives

When the project has no stated policy, start conservative and record the assumption:

- One-column, intrinsic-first layout, then add a medium and a wide breakpoint only where measured.
- Fluid type with `clamp()` bounded by a legible minimum and a maximum at least twice the minimum.
- Container queries for components, media queries for the page shell.
- Touch targets at least 44 by 44 CSS pixels for primary controls, and never below 24 by 24.
- No orientation lock, no zoom suppression, no fixed heights on text.

These are defaults, not requirements. The project's support matrix and acceptance criteria override them, and each assumption should be confirmed or replaced.

### Query choice

| Need | Use |
|---|---|
| Page shell changes columns | Media query on width |
| Card adapts inside a sidebar or a grid cell | Container query on the card's container |
| Different hover behavior | `@media (hover)` / `(pointer)` |
| User prefers less motion | `prefers-reduced-motion` |
| Dark or high-contrast theme | `prefers-color-scheme`, `prefers-contrast` |
| Print layout | `@media print` |

## Correctness, security and operations

**Correctness**

- Content order in the DOM should match reading order; do not rely on visual reordering alone.
- Avoid hiding essential content at narrow widths. If it must be collapsed, provide an operable disclosure.
- Test with the longest realistic strings and the largest text settings.
- Do not use device width or user-agent sniffing where a feature query or content query works.

**Security and privacy**

- Responsive embeds and third-party widgets can expand the attack surface; review iframes, scripts and remote resources at every breakpoint.
- Hidden-but-present content is still in the DOM and the accessibility tree; do not hide sensitive data with CSS alone.
- Viewport settings that disable zoom harm users; never set `user-scalable=no` to fix a layout bug.

**Performance and operations**

- Art direction with many breakpoint-specific assets multiplies downloads; use responsive images with `srcset`/`sizes` instead of per-breakpoint files where possible.
- Test on real low-end devices, not only a resized desktop window; layout cost and font loading differ.
- Keep breakpoints in tokens so design and code cannot drift.

Version-dependent advice: container queries, `clamp()`, `:has()` and newer media features have browser support that changes. Check the project's support matrix before relying on one.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Breakpoints at device names, not at layout failure | Move them to where the design actually breaks. |
| Horizontal scroll at 320px | Find the fixed-width element; use intrinsic sizing and wrapping. |
| Text clipped in a fixed-height card | Remove fixed heights; allow content to grow. |
| Touch target too small | Increase the hit area, not just the icon. |
| Layout works only in a full-page preview | Test the component inside its real container. |
| Zoom to 200% loses content | Use relative units, wrapping and reflow. |
| Orientation locked without reason | Remove the lock; support both orientations. |
| RTL or long strings overflow | Test with the real locale and logical properties. |

If the support matrix, minimum width or acceptance criteria are unknown, stop and report the blocker instead of guessing.

## Verification and completion criteria

Complete when:

- breakpoints or container thresholds are documented with the reason for each;
- content survives at the narrowest supported width without two-dimensional scrolling (except genuinely two-dimensional content);
- type scales fluidly between a legible minimum and a safe maximum;
- interactive targets meet the project's stated minimum and are spaced;
- both orientations, 200% zoom and 200% text resize work;
- the design was tested at the target widths with real content, in RTL and with long strings where applicable;
- results and untested combinations are recorded.

Verification methods: resize the browser to each target width and both orientations; apply 200% zoom and large font settings; test in a narrow container as well as a full page; compare screenshots; check that no content is clipped or hidden. Report the exact widths, browsers and settings tested.

## Related first-party skills

Load only what the task needs.

- `ui-ux-design`: family entry point for broad design work.
- `ui-ux-design-design-system`: breakpoint and spacing tokens.
- `ui-ux-design-visual-design`: type scale and spacing decisions used by fluid rules.
- `ui-ux-design-design-review`: reviewing the finished surface.
- `frontend`: layout implementation fundamentals and capability selection.
- `frontend-accessibility`: verifying reflow, target size and orientation conformance.

## External recommendations

None. Use official documentation and first-party guidance.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024. https://www.w3.org/TR/WCAG22/ (opened 2026-12-08).
- MDN, *CSS media queries*, last modified 2025-12-16. https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries (opened 2026-12-08).
- MDN, *CSS container queries*, last modified 2026-07-08. https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries (opened 2026-12-08).
- MDN, *`clamp()` CSS function*, last modified 2026-11-12. https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/clamp (opened 2026-12-08).
- MDN, *`<meta name="viewport">`*, last modified 2026-09-23. https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport (opened 2026-12-08).

## Reference map

| File | Load when |
|---|---|
| [Breakpoints and fluid layout](references/breakpoints-and-fluid.md) | Choosing breakpoints, query types, fluid type or intrinsic layout |
| [Content priority and touch](references/content-priority-and-touch.md) | Deciding what survives at narrow widths, density, orientation and target sizes |
| [Testing and reflow](references/testing-and-reflow.md) | Planning width, zoom, orientation and RTL tests |
| [Failure modes](references/failure-modes.md) | Diagnosing overflow, clipping or broken adaptation |
| [Sources](references/sources.md) | Checking the exact criterion, CSS behavior or source date |
