# Content priority and touch

## When to load this reference

Load when deciding what survives at narrow widths, how density changes, how touch targets are sized, or how orientation and input type affect the design.

## Content priority

Before choosing layout, rank the content:

1. **Primary task.** The action or information the screen exists for. It must remain visible and operable at the narrowest width.
2. **Supporting context.** Helpful but not required to complete the task. May collapse behind a disclosure.
3. **Secondary and navigational.** May move to a menu, a separate screen or a footer.
4. **Decorative.** Safe to drop.

Rules:

- Never hide the primary task, even if it is crowded; change the layout instead.
- If content is collapsed, it must be reachable through an operable control, not merely removed.
- Hiding with `display: none` removes it from the accessibility tree; hiding with `visibility` or an off-screen technique does not. Choose deliberately and never rely on CSS to hide sensitive data.
- Preserve DOM order for reading and keyboard order; visual reordering should not invert meaning.

## Density

Density is a design decision, not a byproduct:

| Context | Tendency |
|---|---|
| Wide screen, data-heavy (admin, tables) | Higher density, more rows, smaller but still compliant controls |
| Narrow screen | Lower density, stacked cards, larger targets |
| Touch input | Larger targets and spacing |
| Pointer input | Smaller targets acceptable, but keep a comfortable floor |

Keep the task identical across densities; only spacing and presentation change. A compact table that drops columns has changed the task, not the density.

## Touch targets

- WCAG 2.2 Target Size (Minimum), level AA: 24 by 24 CSS pixels, or spacing such that a 24px circle centered on each target does not overlap another target or its circle. Inline links in a sentence are exempt.
- Platform guidance is often larger: 44 by 44 (Apple) or 48 by 48 (Android/Material-ish conventions). Confirm against the platform's current documentation, not memory.
- The hit area may be larger than the visible icon; use padding or a pseudo-element to extend it.
- Separate adjacent targets. A row of icon buttons with no gap fails both usability and often the spacing exception.
- Do not shrink targets to fit more controls; reduce the number of controls or move them.
- Keyboard focus must still be visible and operable regardless of size.

## Orientation

- Support both portrait and landscape unless a specific orientation is essential to the content (a check, a piano, a projector slide).
- Test landscape on short screens: vertical space is the constraint, and sticky headers can consume it.
- Do not lock orientation to fix a layout bug; fix the layout.

## Input modality

- `@media (hover: hover)` for hover-only affordances; always provide a focus and touch path.
- `@media (pointer: coarse)` for touch-specific sizing.
- Support keyboard and switch input at every width.
- Respect `prefers-reduced-motion` for any animated transition between layouts.

## Zoom and text resize

- 200% text resize and 200% browser zoom must not lose content or function.
- Avoid fixed heights and `overflow: hidden` on text containers.
- Test with a large default font size, not only zoom.

## Checklist

- [ ] Primary task survives at the narrowest width.
- [ ] Collapsed content is reachable.
- [ ] DOM order matches reading order.
- [ ] Targets meet the stated minimum and are spaced.
- [ ] Both orientations work.
- [ ] Hover-only behavior has a focus and touch equivalent.
- [ ] 200% zoom and text resize pass.
